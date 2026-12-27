# C

C runs inside its test runner's image, `worlds/c-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/c-test-runner.
`bin/build-program.sh` builds every `.c` file in the folder once with `gcc -std=c99 -Wall -Wextra -pedantic`, in about 0.07 seconds, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario, in a few milliseconds.
The compiler's warnings come back at the start of each scenario's error output.

C has no way to find the caller's line at run time.
So each of a world's functions is a macro in the world's header, and the macro passes `__LINE__` to `exec_interop`.
A program can call `move()`, and can't take the address of `move`.
A program that defines its own function named `move` will not compile.

`exec_interop` stops the program with `_exit`, after flushing its output, so an `atexit` handler in the student's code can't keep the program alive.

## Features

The runner's `features-list` branch, https://github.com/iHiD/c-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/c-test-runner/pull/3, also announces `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` with the kind `compile` for each error gcc reports, with the line, and `file`, `start_column`, `end_line`, `end_column` and `raw`.
  gcc's SARIF output gives the positions.
- If the program crashes, the runner sends `@error_raised` with the kind `runtime` and the signal as the type, such as `SIGSEGV`, then one `@error_frame_added` for each place in `main.c` that was running.
- If an `assert` fails, the type is `SIGABRT` and the message is `Assertion failed:` and the assertion.

The line and the frames cover `main.c` only.
