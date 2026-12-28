# Nim

Nim runs inside its test runner's image, `worlds/nim-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/nim-test-runner.
`bin/build-program.sh` builds `main.nim` once with `nim c --cc:tcc`, as the runner builds its tests, and leaves the program in the folder as `program`.
The build takes about 1.2 seconds in the image emulated on a Mac, because the image is `linux/amd64` only.
`bin/run-program.sh` runs that program for each scenario, in about 0.03 seconds.
The compiler's warnings come back at the start of each scenario's error output.
The build turns the compiler's hints off, so an unused variable is not reported.
The build keeps the compiler's cache in the folder as `nimcache`.

A program starts with `import maze`, with the world's name in place of `maze`.
A world's functions are in camel case, such as `turnLeft()` and `canMove()`.
Nim treats `turn_left()` as the same name, so that works too.

Each of a world's functions is a template, and the template passes `instantiationInfo().line` to `execInterop`, which is the line of the code that calls it.
A program can call `move()`, and can't pass `move` as a value.
A call made inside a student's own template reports either its line inside that template or the line that uses the template.
Nim's own `move(x)`, which takes one argument, still works.
If a program defines its own `proc move()`, Nim uses the program's proc and gives no error.

Importing the world's module opens the pipes and sends `program_started`, before the first line of the student's code.

`execInterop` stops the program with `exitnow`, after flushing its output.
Nothing in the student's code can catch that: no `except` or `finally` block runs, and no exit proc.

A compile error has the form `main.nim(4, 14) Error:`, and an unhandled exception prints a stack trace with `main.nim(7)`, so the engine marks the line of both.

## Features

The runner's `features-list` branch, https://github.com/iHiD/nim-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/nim-test-runner/pull/3, also announces `programs.structured_errors`.

- If the code doesn't compile, the build sends `@error_raised` with the kind `compile`, the line, and `file`, `start_column` and `raw`.
  Nim stops at the first error, so the build sends one.
- If the program stops with an exception that nothing catches, the runner sends `@error_raised` with the kind `runtime` and the exception's type, such as `IndexDefect`, then one `@error_frame_added` for each place in `main.nim` in the traceback.
- If a signal stops the program, the type is the signal, such as `SIGSEGV`.

The line and the frames cover `main.nim` only.

The runner's `executed-lines` branch, https://github.com/iHiD/nim-test-runner/pull/4, announces `programs.stdout` and `programs.executed_lines`.

- `build-program.sh` builds a generated `.trace/main.nim`, whose macro reads `main.nim` at compile time and adds a call to the tracer before each statement, keeping the student's lines.
  If that copy doesn't compile, the build compiles `main.nim` as it is, and `@launched` leaves out `programs.executed_lines`.
- The program sends `@line_started` before each statement of `main.nim`, in procs and lambdas as well as at the top level.
  A `for` or `while` line is sent each time the loop goes round, with the `for` loop's variables.
- `@variable_changed` follows each `var` or `let`, each assignment, and each call statement that changed a variable passed to it, such as `inc x` or `x.add(1)`.
  A proc's parameters are sent on the proc's own line.
- Values are Nim's `$`, with strings quoted, cut at 100 bytes.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The block passed to a template, such as unittest's `check:`, and code that runs while compiling send no lines.
Only `main.nim` is traced.

The runner's `stdout-per-line` branch, https://github.com/iHiD/nim-test-runner/pull/5, announces `programs.stdout` and `programs.stdout_per_line`.

- Every module imports the runner's `worlds_stdout.nim`, whose `echo` template replaces `system.echo` and knows the line that called it.
- Each `echo` in `main.nim` sends `@stdout_written` with its line, then writes the text to stdout as well, and the engine cuts it out of stdout.

Prints in other files, and writes that bypass `echo` (such as `stdout.write`), reach stdout with no line.
