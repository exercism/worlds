# Zig

Zig runs inside its test runner's image, `worlds/zig-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/zig-test-runner.
`bin/build-program.sh` builds `main.zig` once with `zig build-exe`, in about a second, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario, in about 0.1 seconds.
Both times were measured on a Mac, where the image is emulated.
The build uses Zig's default mode, Debug, so a program that goes wrong stops with a panic that names its line.
A program can use the standard library and no packages.

The image is `linux/amd64` only.
On an ARM Mac, `docker build` needs `--platform linux/amd64`, and the Dockerfile's last step stops, because the tool it runs, `bin/zir-cache`, doesn't start under Rosetta.
To build there, let that one command fail, for example by adding `|| true` after it in a copy of the Dockerfile.
The runner works without the tool, and a build is then a little slower.

A program starts with `const maze = @import("maze.zig");`, with the world's name in place of `maze`.
Zig has no way to bring a file's functions into scope by themselves, so each call names the world: `maze.move()`.
Function names are in Zig's camel case, such as `maze.turnLeft()` and `maze.canMove()`.
A program's own `move` and the world's `maze.move` are different names, so neither replaces the other.
The library template adds an underscore to a function or argument named after a Zig keyword.
No function in the two worlds needs one.

## How a call finds its line

Zig has no way to pass the caller's line to a function.
So each of a world's functions is `noinline` and passes `@returnAddress()` to `interop.exec`, which looks that address up in the program's own debug information.
The address is in the code that made the call, so a call through a function value, such as `const step = maze.move;` and `step();`, reports the line that has `step()`.
A call from a second file reports its line in that file.

The program has to keep its debug information.
A student who builds by hand with `-fstrip` gets line 0 on every call.

## Stopping the program

Zig runs no code before `main`, so the interop layer opens the pipes and sends `program_started` on the first call.
`interop.exec` stops the program with `std.process.exit`.
Nothing in the student's code can catch that, and none of its `defer` blocks run.
If a program writes to stdout through its own buffered writer, anything it hasn't flushed is lost when the program stops.
`std.debug.print` writes to stderr straight away.

The interop layer makes one call at a time and has no lock, so a program calls the world from one thread.
A string returned by one of a world's functions lasts until the program ends.

A compile error has the form `main.zig:5:9: error:`, and a panic's first frame has the same form, so the engine marks the line for both.

## Features

The runner's `features-list` branch, https://github.com/iHiD/zig-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/zig-test-runner/pull/3, also announces `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` with the kind `compile` for each error Zig reports, with the line, and `file`, `start_column` and `raw`.
  Zig stops at the first error that its semantic analysis finds in a function.
- If the program panics, the runner sends `@error_raised` with the kind `runtime` and the type `panic`, then one `@error_frame_added` for each place in `main.zig` in the trace.
- If `main` returns an error, the type is `error` and the message is the error's name.

The line and the frames cover `main.zig` only.

The runner's `executed-lines` branch, https://github.com/iHiD/zig-test-runner/pull/4, sits on `features-list` and adds `programs.executed_lines`.

- `bin/build-program.sh` builds the code as it is, then builds it again from a copy of `main.zig` with tracer calls, written by a rewriter that uses Zig's own parser, `std.zig.Ast`.
  Every line and column of the student's code stays where it was, so world calls and panics keep their places.
- The program sends `@line_started` before each statement, and again each time a loop goes round.
  Several statements on one line send it once, unless one of them calls a function, so each world call on a line gets its own step.
- It sends `@variable_changed` after each `var`, `const` and assignment, for parameters on the `fn` line, and for names captured by `for`, `while`, `if` and `switch`.
  After a call that may change a variable, such as `list.append(gpa, 4)` or `fill(&grid)`, the variable is sent if its value changed.
- Values are numbers, strings in quotes, `.left`, `null`, `error.TooFar`, or Zig's `{any}` text, such as `{ 1, 7, 3 }`.
  Allocators, `std.Io`, writers and `std.process.Init` aren't sent.
- The tracer writes to the calls pipe itself, so the lines before the first world call arrive before `program_started`.
- If the traced copy fails to compile, the build drops the variable calls on the lines Zig names and tries once more, then falls back to the plain program.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

Only `main.zig` is traced.

The runner's `stdout-per-line` branch, https://github.com/iHiD/zig-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.

- `bin/build-program.sh` builds the program again with a root file that gives `std.debug.print`, and a `main` that takes `std.process.Init`, an `std.Io` that sends every write to stdout or stderr as `@stdout_written`, in place of the output.
  The student's file is unchanged.
- The line is the first place in `main.zig` on the stack, so a print in a helper has the helper's line.
- `std.debug.print`, aliases of it, `std.log` and writers on `std.Io.File.stdout()` are all caught.
  A buffered writer's text comes at the line of its `flush`.
- A panic's report still goes to stderr.

A program that makes its own `Io` writes to stdout or stderr with no line.
