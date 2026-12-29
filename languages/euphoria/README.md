# Euphoria

Euphoria runs inside its test runner's image, `worlds/euphoria-test-runner`, which has OpenEuphoria 4.1.0.
The runner's script is on the `run-program` branch of https://github.com/iHiD/euphoria-test-runner.
`bin/run-program.sh` runs `eui -batch main.ex` and nothing more.
The runner has no build script, because `eui` is an interpreter and nothing is built.
A scenario takes about 0.24 seconds in the image, which is built for x86-64 and emulated on an Apple Silicon Mac.
About 0.15 seconds of that is `eui` reading the standard library files that the interop layer includes.

A program is `main.ex`, and it starts with `include maze.e`, with the world's name in place of `maze`.
A world's functions keep their own names, such as `turn_left()`.
A function that says yes or no returns 1 or 0.
If a program defines its own `move`, Euphoria uses the program's routine and gives no error, so the world never hears of the call.

## How a call finds its line

The interop layer reads the call stack with `call_stack()` from `euphoria/debug/debug.e`, and takes the nearest frame in `main.ex`.
So the student's code has to stay in that file for its lines to be reported.

A frame holds the line that runs after its call returns, and not the line of the call.
After a call to a procedure, that is the line of the next statement.
So every function of a world is a Euphoria `function`, and one that has nothing to say returns 0.
Euphoria lets a program call a function as a statement and drop the result, so a student still writes `move()`.
The statement that called a function still has the result to deal with, so the frame holds the line of the call.
This depends on how OpenEuphoria 4.1.0 compiles a call, and nothing in its manual promises it.

- A call in a statement that covers several lines is reported on the statement's first line.
- A call made through `call_func` with a `routine_id` was not tried.

## Running and stopping

The interop layer sends `program_started` when `interop.e` is included, before the first line of `main.ex` runs.
It stops the program with `abort`.
Euphoria has no exceptions, so a program can't catch the stop.

A syntax error has the form `main.ex:6` on a line of its own, followed by the message, and the engine marks that line.
Euphoria names the line where it gave up, which can be the line after the mistake.
A run-time error has the same form, and the engine marks its line.
After a run-time error `eui` also writes `ex.err` to the program's folder.

## Building the image on an Apple Silicon Mac

The runner's Dockerfile on `run-program` unpacks OpenEuphoria with `tar` in `ubuntu:26.04`, and that step fails under emulation with "Cannot open: Function not implemented".
The `executed-lines` branch unpacks it in an `ubuntu:24.04` build stage and copies it into the same base image, and that Dockerfile builds under emulation.

## Features

The runner's `features-list` branch, https://github.com/iHiD/euphoria-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The three feature branches below run `eui-worlds`, which is OpenEuphoria 4.1.0 built in the image from the source in the release, with the runner's `program/euphoria-4.1.0-worlds.patch`.
The patch makes the debugger's `read_object()` take a reference, makes `call_stack()` walk the stack as the error traceback does, traces top-level declarations that have an initial value, and shows a routine's parameters before its declarations run.
With the released `eui`, the interop layer's `call_stack()` reads below the bottom of the stack, and the error traceback then names the wrong line.
The tests keep the released `eui`.

The runner's `executed-lines` branch, https://github.com/iHiD/euphoria-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- `bin/run-program.sh` runs `program/run.ex`, which includes the tracer, turns on `with trace` and `trace(1)`, and then includes `main.ex`.
  Euphoria's debugger interface in `euphoria/debug/debug.e` calls the tracer at each traced line and after each assignment.
- The tracer sends `@line_started` for each line of `main.ex`.
  `end for` and `end while` report the loop's first line, and other `end` lines are left out.
- After each assignment it sends `@variable_changed` with the line from `call_stack()`, so a variable set from a function's result is sent on the caller's line, after the function's lines.
  Values are shown as Euphoria literals, with text in quotes.
  A routine's parameters are sent on its first line.
- After 10,000 lines the tracer sends `@lines_stopped`, turns tracing off, and the program carries on.
- A program that calls `trace(0)` or uses `without trace` stops its own lines being reported.

The runner's `structured-errors` branch, https://github.com/iHiD/euphoria-test-runner/pull/4, sits on `executed-lines` and adds `programs.structured_errors`.

- After a failed run, `bin/run-program.sh` reads the `ex.err` that `eui` wrote, and sends the error.
- A compile error is of the kind `syntax` if its message starts "Syntax error", and `compile` otherwise, with its line, the column of the token before the caret, and the text as `raw`.
  An undeclared name is sent on the line where it is first used, with no column.
- A runtime error is sent with the line in `main.ex` where it happened, then one `@error_frame_added` for each frame, innermost first.
  Euphoria's errors have no class, so the type is empty.
- A crash routine inside the program was tried first, and registering one crashed the released `eui` whenever the interop layer was included.

The runner's `stdout-per-line` branch, https://github.com/iHiD/euphoria-test-runner/pull/5, sits on `executed-lines` and adds `programs.stdout_per_line`.

- `program/worlds_stdout.e` replaces `puts`, `printf` and `print` with Euphoria's `override`.
  Each print to standard output is sent as `@stdout_written` with the nearest line of `main.ex` on the call stack, and doesn't reach standard output.
- `? x` is a statement and can't be replaced, so its output reaches standard output with no line.
