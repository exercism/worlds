# Gleam

Gleam runs inside its test runner's image, `worlds/gleam-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/gleam-test-runner.
`bin/build-program.sh` builds the folder once, in about 0.9 seconds.
`bin/run-program.sh` runs the built program for each scenario, in about 0.16 seconds, nearly all of which is Erlang starting.
The compiler's warnings come back at the start of each scenario's error output.

The folder holds `main.gleam`, the world's module, `interop.gleam` and `interop_ffi.erl`, with no Gleam project around them.
The build script makes a project named `program` inside the folder, with a copy of those files as its `src`, and builds it with `gleam build`.
A program can use the packages that the test runner's image holds, such as `gleam_stdlib`, and no others.

A program starts with `import maze`, with the world's name in place of `maze`, and its entry point is `pub fn main()`.
Function names are the world's own, such as `maze.move()` and `maze.can_move()`.
A function that returns a boolean keeps its name and returns `True` or `False`.

## How a call finds its line

Gleam gives a function no way to learn the line it was called from.
The Erlang call stack doesn't have it either: its lines are counted in the Erlang that Gleam generates, and a call in the last position of a function leaves nothing on the stack.
So each of a world's functions has a twin that takes the line, such as `move_at(line: Int)`, which returns the function to call.
The build script first builds the code as the student wrote it, so every error and warning shows the student's own text.
Then it runs `files/preprocess.escript` over its copy of the code and builds again.
The escript rewrites `maze.move()` on line 7 into `maze.move_at(7)()`.

The escript follows a file's imports, so it also rewrites these:

- `m.move()` after `import maze as m`.
- `move()` and `go()` after `import maze.{move, turn_left as go}`.
- A function that is named and not called, as in `let step = maze.move`.
  Every call through `step` reports the line of the `let`.

It reads the code as text and not as Gleam, which has two costs:

- After `import maze.{move}`, a variable or a parameter named `move` is rewritten too, and the second build fails with an error that shows the rewritten text.
  A label such as `move:` is left alone.
- The plain `maze.move()` still exists, and reports line 0.
  A student who builds the folder by hand, without the escript, gets that one.

## Running and stopping

The runner starts the program the way `gleam run` does, through the `program@@main` module that Gleam generates, without the build tool in front of it.
Gleam runs no code before `main`, so the interop layer opens the pipes and sends `program_started` on the first call.
One process holds both pipes and makes one call at a time, so calls from another process work.
Erlang's line readers wait for a full buffer or the end of the file, so the interop layer reads each reply a byte at a time.

`interop.exec` stops the program with Erlang's `halt`, which the student's code can't catch.

A compile error has the form `main.gleam:7:3`, and the engine marks its line.
A `panic`, a `todo` or a failed `let assert` prints `src/main.gleam:7`, and the engine marks that line.
For any other crash on the runner's `run-program` branch, which uses Gleam 1.10, Gleam prints the line that Erlang gives, which is counted from the start of the function in the generated Erlang and can be a few lines out.
On Gleam 1.19, every line is right.
Gleam prints a crash with colour codes, and the Output panel shows them as they are.

## Docker Desktop

Erlang 27, which the image holds, looks up the container's own name when it starts, unless the name has a dot in it.
With no network on Docker Desktop that lookup takes five seconds.
So `engine/image.go` gives every container the name `worlds.invalid`.

## Features

The runner's `features-list` branch, https://github.com/iHiD/gleam-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

The runner's `gleam-1.19` branch, https://github.com/iHiD/gleam-test-runner/pull/3, sits on `features-list` and moves the image from Gleam 1.10.0 to Gleam 1.19.2.
Since 1.19, Gleam compiles each module to Erlang abstract forms that hold the line of the Gleam source on every node.
The upstream runner is still on Gleam 1.10.0.

Each of the three features below sits on `gleam-1.19`.
Each puts the runner's own Erlang modules in `program/`, which `bin/build-program.sh` compiles into the program's `.worlds` folder.
After `gleam build`, the build compiles the forms Gleam made for `main.gleam` again with the runner's options, without the `inline` option that Gleam asks for, and writes the result over `main.beam`.
`bin/run-program.sh` starts the program with `program@@main:run/1`, as `gleam run` does, with a runner module in place of `main`.

The runner's `executed-lines` branch, https://github.com/iHiD/gleam-test-runner/pull/4, announces `programs.executed_lines`.

- A parse transform adds a call before each expression of every body with its line, and a call after each `let` that binds a new variable.
- The program sends `@line_started` before each line that runs, and `@variable_changed` for each new binding, with the Gleam name and the value as `string.inspect` writes it.
  A function's parameters are sent on the line where each is named, and the variables bound by a `case` clause or a `let assert` on the clause's line.
- Nothing is added after a body's last expression, so a recursive call in last position stays a tail call.
- If the traced compile fails, Gleam's build runs, and `@launched` leaves out `programs.executed_lines`.
- After 10,000 lines the program sends `@lines_stopped` and carries on.

The runner's `structured-errors` branch, https://github.com/iHiD/gleam-test-runner/pull/5, announces `programs.structured_errors`.

- If the build fails, the runner reads the text of `gleam build`, and sends each error in `main.gleam` as `@error_raised` with the error's title as the type (such as `Unknown variable`), `file`, `start_column`, `end_column` and `raw`.
- A "Syntax error" has the kind `syntax`, and only the first is sent.
  Other errors have the kind `compile`.
- If the program crashes, the runner sends `@error_raised` with the kind `runtime`, and one `@error_frame_added` for each frame in `main.gleam`.
  A `panic`, `todo`, `assert` or `let assert` gives its own type (such as `let_assert`), message and line.
  Then Gleam prints the crash on the error output as it always does.
- A call in the last position of a function leaves no frame, so its caller is missing from the stack.
  The build turns off the compiler's type optimisation, which would otherwise make a call that it can prove will fail into such a call.

The runner's `stdout-per-line` branch, https://github.com/iHiD/gleam-test-runner/pull/6, announces `programs.stdout_per_line`.

- The runner gives the program a group leader that sends each print as `@stdout_written` before it replies, so prints arrive in order with the world calls.
- A parse transform turns each `io.println` and `io.print` in `main.gleam` into a call that notes its line, because a print in the last position of a function leaves no frame on the stack.
  A print passed as a function, as in `list.each(names, io.println)`, has the line where it is passed.
- A print from a library has an empty line, and `io.println_error` and `echo` go to the error output.
