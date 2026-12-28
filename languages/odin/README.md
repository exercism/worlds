# Odin

Odin runs inside its test runner's image, `worlds/odin-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/odin-test-runner.
`bin/build-program.sh` builds the folder's `main` package once with `odin build`, along with the packages in the folder that it imports, and leaves the program in the folder as `program`.
The build takes about 0.45 seconds.
`bin/run-program.sh` runs that program for each scenario, in about 0.015 seconds.
The compiler's warnings come back at the start of each scenario's error output.
A program can use the packages that come with Odin and no others.

The runner's Dockerfile takes the processor as a build argument, so on an ARM Mac the image builds natively with `docker build --build-arg ARCH=arm64`.
Without the argument the image is `linux/amd64`.

## The packages

In Odin a folder is a package, so the world's library and the interop layer are each a folder next to `main.odin`.
The library is `maze/maze.odin`, with the world's name in place of `maze`, and the interop layer is `interop/interop.odin`.
The interop layer is listed under `extra` in `config.json`, because a file in `files/` can't go in a folder of its own.

A program starts with `package main` and `import "maze"`.
Odin has no way to bring a package's procedures into scope by themselves, so each call names the world: `maze.move()`.
Procedure names are in Odin's snake case, such as `maze.turn_left()` and `maze.can_move()`.
A program's own `move` and the world's `maze.move` are different names, so neither replaces the other.
The library template adds an underscore to a procedure or argument named after an Odin keyword.
No function in the two worlds needs one.

## How a call finds its line

Each of a world's procedures has a last parameter `loc := #caller_location`, which Odin fills in with the place in the code that makes the call.
`interop.exec` sends that place's line.
`loc` is a `runtime.Source_Code_Location`, and a number doesn't convert to one, so `maze.move(3)` doesn't compile.
A call through a procedure value, such as `step := maze.move` and `step()`, reports the line that has `step()`.

## Starting and stopping the program

The interop layer opens the pipes and sends `program_started` from an `@(init)` procedure, which Odin runs before `main` in every program that imports the world.
`interop.exec` stops the program with C's `_Exit`.
Nothing in the student's code can catch that, and none of its `defer` statements run.

The interop layer makes one call at a time and has no lock, so a program calls the world from one thread.
A string returned by one of a world's procedures lasts until the program ends.

A compile error has the form `main.odin(5:9) Error:`, and a failed bounds check or assertion has the form `main.odin(5:9) Index 5 is out of range`, so the engine marks the line for both.
A crash from a signal, such as writing through a `nil` pointer, has no line.

## Features

The runner's `features-list` branch, https://github.com/iHiD/odin-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The three features below need the interop layer's `interop.event`, which sends an event on the calls pipe through the same buffer as the calls, so events stay in order with them.
Events wait in that buffer until the next call, `interop.flush` or the end of the program.

The runner's `executed-lines` branch, https://github.com/iHiD/odin-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- After the plain build, `bin/build-program.sh` builds a copy of the folder in which `main.odin` has calls to a line tracer added on the lines they belong to, so no line moves.
  The rewriter uses `core:odin/parser`, Odin's own parser, and the tracer is one more file in the copy's `main` package, so the calls need no import.
- The program sends `@line_started` before each statement, and each time a loop's condition or an `else if` is checked.
  A line with several statements sends its line once, until a variable changes or another procedure runs.
- It sends `@variable_changed` after each assignment or declaration, for a procedure's parameters on its signature line, and for each variable passed to a call as `&x`.
  Values are shown as Odin writes them, such as `"bob"`, `Point{x = 1, y = 2}` and `{4, 5}`.
- After 10,000 lines the program sends `@lines_stopped` and carries on.
- If the copy doesn't build, the plain program runs, and `@launched` leaves out `programs.executed_lines` and `programs.stdout_per_line`.

The runner's `stdout-per-line` branch, https://github.com/iHiD/odin-test-runner/pull/4, sits on `executed-lines` and adds `programs.stdout_per_line`.

- The traced copy points `os.stdout` at a `File` of its own, so each `fmt` print is sent as `@stdout_written` with the line the tracer says is running.
- Writes that bypass `os.stdout`, such as `core:c/libc`'s `printf`, reach standard output with no line.

The runner's `structured-errors` branch, https://github.com/iHiD/odin-test-runner/pull/5, sits on `features-list` and adds `programs.structured_errors`.

- If the build fails, the runner runs `odin check . -json-errors` and sends each error as `@error_raised`, with `file`, `start_column`, `end_column` and `raw`.
  Odin labels a syntax error as a warning that starts `Syntax Error: `, so those have the kind `syntax`, and only the first is sent.
- A file added to the program catches the trap that follows each of Odin's run-time checks, reads the runtime's message from error output, and sends `@error_raised` with the kind `runtime` and a type such as `bounds_check`, `panic` or `assertion`.
  A crash with no message, such as reading through a `nil` pointer, has no line unless the tracer is in the program.
- With the tracer in the program, the error also has a frame for each traced procedure, and the column in the student's own file.
