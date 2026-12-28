# Crystal

Crystal runs inside its test runner's image, `worlds/crystal-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/crystal-test-runner.
`bin/build-program.sh` builds `main.cr` once with `crystal build`, in about 1.1 seconds, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario, in about 0.01 seconds.
The compiler keeps the object files of each program in a cache folder named after the program's path.
The image holds the object files of a small program, and the build script copies them into a new program's cache folder, so the compiler doesn't compile the standard library again.
Without that copy the build takes about 3.3 seconds.
A program can use the standard library and no shards.

A program starts with `require "./maze"`, with the world's name in place of `maze`.
A world's functions are top-level methods, as they are in Ruby.
A function that returns a boolean loses its `is_` and gains a question mark, so `is_alien_above` is `alien_above?`.

Each of a world's functions takes the caller's line as a last argument with the default `__LINE__`.
Crystal fills that default in where the call is written, so every call carries the line of the student's code that made it.
If a program passes a number of its own, such as `move(3)`, the call reports that number as its line.
If a program defines its own `move` with no arguments, Crystal uses the program's method in place of the world's and gives no error.

The interop layer opens the pipes and sends `program_started` when the world's file is required.

`Interop.exec` stops the program with `Process.exit`, after flushing its output.
The student's code can't rescue that, and no `ensure` block or `at_exit` handler runs.

A compile error has the form `In main.cr:4:9`, and the engine marks its line.
An exception that nothing rescues prints a trace with `from main.cr:6:6` in it, and the engine marks that line.
If the trace has no line from the student's file, the engine marks the line of the standard library's own `main.cr`, which is the wrong line.

## Features

The runner's `features-list` branch, https://github.com/iHiD/crystal-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/crystal-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- `bin/build-program.sh` builds a copy of `main.cr` with calls to a line tracer added as text, using the compiler's own parser.
  A location pragma after each added piece keeps every line and column of the student's code, in compile errors and in stack traces.
- The program sends `@line_started` before each statement at the top level and in methods, blocks, loops, `if`, `unless`, `case` and `begin`.
  A block, loop or `if` written on one line sends its line once, so `2.times { move }` is one line with two calls.
- It sends `@variable_changed` for assignments to local variables, for method and block parameters on the line that declares them, and for a variable changed through a method in a statement such as `items << 3`.
  The value is its `inspect`, cut at 200 characters.
- If the traced copy doesn't build, the build falls back to the plain program, and `@launched` leaves the feature out.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

Only `main.cr` is traced.
Assignments in the condition of an `if`, `while` or `case` and instance variables aren't reported.

The runner's `structured-errors` branch, https://github.com/iHiD/crystal-test-runner/pull/4, sits on `features-list` and adds `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` from the compiler's `-f json` output, with the line, `file`, `start_column`, `end_line`, `end_column`, the message and `raw`.
  If `crystal tool format` can't parse `main.cr`, the kind is `syntax`, and otherwise it is `compile`.
  The type is empty, because the compiler gives no error codes.
- If an exception escapes the program, an `at_exit` handler sends `@error_raised` with the kind `runtime` and the exception's class (such as `IndexError`), then one `@error_frame_added` for each place in `main.cr` on its stack.

Stack frames have their lines in the amd64 image.
In an arm64 build of the image they have none, so a runtime error there has no line or frames.
A stack overflow kills the program before `at_exit` runs.

The runner's `stdout-per-line` branch, https://github.com/iHiD/crystal-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.

- `puts`, `print`, `printf`, `p` and `pp` are macros whose `__LINE__` default is the caller's line, so each print in `main.cr` sends `@stdout_written` with its line, and still prints.
- A print in a helper has the helper's line.

Writes through `STDOUT.puts` or another `IO` reach the page as plain stdout, with no line.
A student's own method named `puts` is hidden by the macro.

All three branches have the compiler read the runner's `program/lib/worlds_prelude.cr` in place of the standard prelude, so the runner's code is part of the program without a `require` in `main.cr`.
