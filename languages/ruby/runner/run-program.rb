# Stands in for the Ruby test runner's bin/run-program.sh until that exists.
# It runs main.rb, and reports syntax errors and exceptions with their lines.
#
# Usage: ruby run-program.rb <folder>

require "json"
require "prism"

class ProgramLauncher
  ENTRY_FILE = "main.rb".freeze
  FEATURES = %w[line_errors].freeze

  def initialize(input_path)
    @path = File.expand_path(ENTRY_FILE, input_path)
    @calls = File.open(ENV.fetch("INTEROP_CALLS"), "w")
    @calls.sync = true
  end

  def call
    Dir.chdir(File.dirname(path))
    $PROGRAM_NAME = path

    record("launched", features: FEATURES)
    program.eval
  rescue SystemExit
    raise
  rescue SignalException => e
    record("stopped", stack(e).first&.fetch(:line))
    raise
  rescue Exception => e
    report_runtime_error(e)
    exit 1
  end

  private
  attr_reader :path

  def program
    RubyVM::InstructionSequence.compile_file(path)
  rescue SyntaxError => e
    report_syntax_error(e)
    exit 1
  end

  def report_syntax_error(exception)
    error = Prism.parse_file(path).errors.min_by { |e| [e.location.start_line, e.location.start_column] }
    warn exception.message
    record(
      "error", error&.location&.start_line,
      kind: "syntax",
      message: error&.message || exception.message,
      column: error && (error.location.start_column + 1),
      raw: exception.message
    )
  end

  def report_runtime_error(exception)
    stack = stack(exception)
    exception.set_backtrace(exception.backtrace.reject { |line| line.start_with?(__FILE__) })
    raw = exception.full_message(highlight: false)
    warn raw
    record(
      "error", stack.first&.fetch(:line),
      kind: "runtime",
      class: exception.class.name,
      message: exception.message,
      stack:,
      raw:
    )
  end

  def stack(exception)
    exception.backtrace_locations.to_a.
      select { |location| location.absolute_path == path }.
      map { |location| { line: location.lineno, label: location.label } }
  end

  # An event is one line with no reply: the type, the line and a JSON value.
  def record(type, line = nil, **data)
    fields = ["@#{type}", line.to_i]
    fields << JSON.generate(data.compact) unless data.empty?
    @calls.puts(fields.join("\t"))
  end
end

ProgramLauncher.new(ARGV[0]).()
