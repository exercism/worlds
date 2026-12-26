# Stands in for the Ruby test runner's bin/run-program.sh until that exists.
# It is the test runner's RunProgram command and its three features, in one
# file with no gems: it runs main.rb once, and sends each line that runs
# (executed_lines), each print (stdout_per_line) and any error
# (structured_errors) to the caller as events.
#
# Usage: ruby run-program.rb <folder>

require "json"
require "prism"
require "error_highlight"

class RunProgram
  ENTRY_FILE = "main.rb".freeze
  FEATURES = { tests: %i[results_per_test], programs: %i[stdout stdout_per_line structured_errors executed_lines] }.freeze
  RUNNER_PATH = __FILE__

  LINE_LIMIT = 10_000
  VALUE_LIMIT = 100

  def initialize(input_path)
    @path = File.expand_path(ENTRY_FILE, input_path)
    # The caller waits for both pipes to be opened, and a program that
    # never loads the library would leave it waiting.
    @calls = File.open(ENV.fetch("INTEROP_CALLS"), "w")
    @calls.sync = true
    @replies = File.open(ENV.fetch("INTEROP_REPLIES"), "r")
    @scopes = [{}]
    @lines = 0
  end

  def call
    $PROGRAM_NAME = path
    Dir.chdir(File.dirname(path))
    capture_output!
    record("launched", features: FEATURES)
    trace.enable(target: program)
    program.eval
  rescue Exception => e
    report_error(e)
  end

  private
  attr_reader :path, :scopes

  def program = @program ||= RubyVM::InstructionSequence.compile_file(path)

  def record(type, line = nil, **data)
    fields = ["@#{type}", line.to_i]
    fields << JSON.generate(data.compact) unless data.empty?
    @calls.puts(fields.join("\t"))
  end

  # stdout_per_line

  def capture_output!
    record_output = method(:record_output)
    $stdout.singleton_class.prepend(Module.new do
      define_method(:write) do |*texts|
        record_output.(texts.join)
        super(*texts)
      end
    end)
  end

  def record_output(text)
    line = caller_locations.find { |location| location.absolute_path == path }&.lineno
    record("stdout", line, text: text.scrub)
  end

  # executed_lines

  def trace
    @trace ||= TracePoint.new(:line, :call, :return) do |trace_point|
      case trace_point.event
      when :call then scopes.push({})
      when :return then scopes.pop
      else record_line(trace_point)
      end
    end
  end

  # A line event is sent before its line runs, so its variables are
  # the ones changed by the line before it in the same method call.
  def record_line(trace_point)
    @lines += 1
    if @lines > LINE_LIMIT
      trace.disable
      return record("lines_stopped", trace_point.lineno)
    end

    variables = variables_in(trace_point.binding)
    changed = variables.reject { |name, value| scopes.last.fetch(name, "nil") == value }
    scopes[-1] = variables
    record("line", trace_point.lineno, depth: scopes.size - 1, variables: changed.empty? ? nil : changed)
  end

  def variables_in(binding)
    binding.local_variables.to_h do |name|
      [name, binding.local_variable_get(name).inspect.scrub[0, VALUE_LIMIT]]
    rescue StandardError
      [name, "?"]
    end
  end

  # structured_errors

  def report_error(exception)
    raise exception if exception.is_a?(SystemExit)

    @trace&.disable
    file = File.basename(path)
    if exception.is_a?(SignalException)
      start_line = stack(exception).first&.fetch(:line)
      record_error(kind: "timeout", message: "The program ran for too long and was stopped.", file:, start_line:)
      raise exception
    elsif exception.is_a?(SyntaxError) && exception.path == path
      report_syntax_error(exception, file)
    else
      report_runtime_error(exception, file)
    end
    exit 1
  end

  def report_syntax_error(exception, file)
    error = Prism.parse_file(path).errors.min_by { |e| [e.location.start_line, e.location.start_column] }
    warn exception.message
    record_error(
      kind: "syntax",
      message: error&.message || exception.message,
      type: exception.class.name,
      file:,
      start_line: error&.location&.start_line,
      start_column: error && (error.location.start_column + 1),
      end_line: error&.location&.end_line,
      end_column: error && (error.location.end_column + 1),
      raw: exception.message
    )
  end

  def report_runtime_error(exception, file)
    stack = stack(exception)
    span = span(exception, stack)
    # Setting the backtrace clears its locations, so they are read first.
    exception.set_backtrace(exception.backtrace.reject { |line| line.start_with?(RUNNER_PATH) })
    raw = exception.full_message(highlight: false)
    warn raw
    record_error(
      kind: "runtime",
      message: exception.message,
      type: exception.class.name,
      file:,
      start_line: stack.first&.fetch(:line),
      **span,
      stack:,
      raw:
    )
  end

  def record_error(start_line:, **data)
    record("error", start_line, **data.merge(start_line:).compact)
  end

  def stack(exception)
    locations = exception.backtrace_locations.to_a
    locations.each_with_index.
      reject { |location, index| built_in?(location, locations[index + 1]) }.
      map(&:first).
      select { |location| location.absolute_path == path }.
      map { |location| { line: location.lineno, file: File.basename(path), function: function_for(location) }.compact }
  end

  # A method written in C has no place of its own in the backtrace.
  # Ruby gives it the place of the code that called it.
  def built_in?(location, caller)
    return false unless caller
    return false if location.label == caller.label

    [location.absolute_path, location.lineno, node_id(location)] == [caller.absolute_path, caller.lineno, node_id(caller)]
  end

  # ErrorHighlight finds the span of the innermost frame, so this
  # only uses it when that frame is in the student's file.
  def span(exception, stack)
    return {} unless exception.backtrace_locations&.first&.absolute_path == path

    spot = ErrorHighlight.spot(exception)
    return {} unless spot && spot[:first_lineno] == stack.first[:line]

    { start_column: spot[:first_column] + 1, end_line: spot[:last_lineno], end_column: spot[:last_column] + 1 }
  rescue StandardError
    {}
  end

  def node_id(location) = RubyVM::AbstractSyntaxTree.node_id_for_backtrace_location(location)
  def function_for(location) = location.base_label.start_with?("<") ? nil : location.base_label
end

RunProgram.new(ARGV[0]).()
