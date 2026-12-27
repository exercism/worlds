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
