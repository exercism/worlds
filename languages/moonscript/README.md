# MoonScript

MoonScript runs inside its test runner's image, `worlds/moonscript-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/moonscript-test-runner.
`bin/build-program.sh` compiles every `.moon` file in the folder to Lua once, in about 0.02 seconds, and writes each `.lua` file next to it.
`bin/run-program.sh` runs the compiled `main.lua` with `lua` for each scenario, in about 0.01 seconds.
The image has MoonScript 0.8 and Lua 5.5.

A world's functions keep their own names, such as `turn_left!` and `can_move!`.
The student's file loads them with `import move, turn_left from require "maze"`, with the world's name in place of `maze`.
A program that assigns its own `move` replaces the world's function without an error, because MoonScript has one kind of assignment.

## How a call finds its line

The build script compiles with `moonc --correlate`, which puts each statement on the same line of the `.lua` file as it has in the `.moon` file.
So the interop layer reads the caller's line with `debug.getinfo`, as the Lua layer does, and takes the nearest frame in the student's file.
The student's code has to stay in `main.moon` for its lines to be reported.

The stack alone gives the wrong line for the last call in a function.
MoonScript returns a function's last expression, so a function that ends with `move!` compiles to `return move()`.
Lua runs that as a tail call and drops the function's frame, and the last line of the file is compiled the same way.
So the build script passes `files/moonc_transform.lua` to `moonc --transform`, which the runner's script does for any folder that has a file of that name.
`moonc_transform.lua` leaves the syntax tree alone and changes how the compiler writes a `return` of a call: `return select(1, move())`, which returns the same values and keeps the frame.

This has three costs:

- `moonc_transform.lua` replaces a function inside MoonScript's compiler (`moonscript.compile.statement`), so it rests on how MoonScript 0.8 is built.
- A function that calls itself as its last step uses more of the stack each time.
  A loop written that way stops with `stack overflow` after about 300,000 rounds.
- A program that assigns its own `select` breaks every function that ends with a call.

## Errors and stopping

The interop layer stops the program with `os.exit`, which `pcall` can't catch.

- A syntax error is in the compiler's form, `main.moon failed to parse at line 3, column 7:` with a tab after the file's name, and `error_line` in `config.json` lets the engine mark its line.
- If a program crashes, the error is Lua's, such as `lua: main.moon:5: attempt to call a nil value (global 'nothing')`, and the engine marks its line.
  `bin/run-program.sh` loads `main.lua` under the name `main.moon`, so the message names the student's file.
- A name that doesn't exist is found when its line runs, and not by the build.

## Features

The runner's `features-list` branch, https://github.com/iHiD/moonscript-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/moonscript-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- The program sends `@line_started` before each statement of `main.moon`, from a copy of the Lua runner's `debug.sethook` tracer.
- After `main.moon` compiles, the build reads MoonScript's syntax tree and writes `main.trace.lua`, which lists where each function's statements start and every word in `main.moon`.
  The tracer uses it to send a function's definition and a table written over several lines as one line, and to leave out MoonScript's own variables, such as `_exp_0`.
- It sends `@variable_changed` for each local or global named in `main.moon` that a line changes, once it has a value.
  A class shows as its name, and an object as its class's name and its fields, such as `Dog {n = 3}`.
- A method's lines can be off by a line or two, because `moonc --correlate` puts a class's code on fewer lines.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.
  A 10,000-line trace takes about 0.2 seconds.

The runner's `structured-errors` branch, https://github.com/iHiD/moonscript-test-runner/pull/4, sits on `features-list` and adds `programs.structured_errors`.

- If a file doesn't compile, the build sends the first error with its line, `file`, `start_column` and `moonc`'s text as `raw`.
  The kind is `syntax` when MoonScript can't parse the file, and `compile` when it parses but doesn't compile.
- An error while the program runs is a `runtime` error, with one `@error_frame_added` for each place in `main.moon` that was running, the innermost first.

The runner's `stdout-per-line` branch, https://github.com/iHiD/moonscript-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.

- Each `print`, `io.write` and `io.stdout\write` is sent as `@stdout_written` with the line of `main.moon` that printed it.
- A subprocess's output, such as from `os.execute`, reaches the output as before, with no line.

All three rely on `files/moonc_transform.lua` for a function's last line.
Without it, Lua's tail call drops the function's frame, so a call, a print or an error frame on that line names the line that called the function.
The runner's `lua-without-tail-calls` branch, https://github.com/iHiD/moonscript-test-runner/pull/6, is another way to keep that frame: it runs programs on a Lua built with tail calls turned off.
