# Free Pascal

Free Pascal runs inside its test runner's image, `worlds/free-pascal-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/free-pascal-test-runner.
`bin/build-program.sh` builds `main.pas` once with `fpc -Mobjfpc -Sh -Sa -Cr -g -gl`, along with the units in the folder that it uses, and leaves the program in the folder as `program`.
The build takes about 0.1 seconds.
`bin/run-program.sh` runs that program for each scenario, in about 5 milliseconds.
The compiler's warnings come back at the start of each scenario's error output.
A program can use the units that come with Free Pascal, such as `SysUtils` and `Classes`, and no packages.

A program starts with `uses Maze;`, with the world's name in place of `Maze`.
The world's unit is in a file with the same capitals, such as `SpaceInvaders.pas`, and Free Pascal on Linux looks for the name as it is written and then in lower case.
So `uses SpaceInvaders;` works and `uses spaceinvaders;` gives "Can't find unit".
A world's functions are in Pascal case, such as `TurnLeft` and `CanMove`, and Pascal reads `turnleft` as the same name.
A call with no arguments needs no brackets, so `Move;` and `Move();` are the same call.

The build uses the `ObjFPC` mode and long strings for a file that names no mode, and the starter file names them as the track's exercises do.
A program that starts with `{$mode Delphi}` builds and runs with the same interop layer and library, because each unit keeps its own mode.

Each of a world's functions is an ordinary procedure or function in the world's unit.
It passes its own frame (`get_frame`) to `Interop.Exec`, which reads from the frame the address that the function returns to, and finds that address's line in the program's debug information with Free Pascal's `lnfodwrf` unit.
So a call through a procedure variable also reports the line that makes it.
The interop layer reads the return address from the slot next to the saved frame pointer, because `get_caller_addr` gives the caller's caller on AArch64 in Free Pascal 3.2.2.
It knows that layout for x86-64 and AArch64, and stops the build on another processor.
A call made from a student's own unit reports its line in that unit's file.

Free Pascal's own `Move`, which copies memory, is hidden by the maze's `Move` in a program that uses `Maze`.
A program that needs it writes `System.Move`.
If a program defines its own `Move`, Free Pascal uses the program's procedure and gives no error.

Using the world's unit opens the pipes and sends `program_started` from the interop unit's `initialization` section, before the program's first line.

`Interop.Exec` stops the program with `FpExit`, after flushing its output.
Nothing in the student's code can stop that: no `except` or `finally` block runs, and no `finalization` section or exit procedure.

A compile error has the form `main.pas(9,3) Error:`, and the build script sends the compiler's messages to error output, so the engine marks its line.
A run-time error prints `line 9 of main.pas`, which `error_line` in `config.json` reads.
Free Pascal 3.2.2 prints the line of code before a `raise` statement for an exception that nothing catches, so the engine marks that earlier line.
A division by zero has no line on AArch64, which is what the image is on an Apple Silicon Mac, and has its line on x86-64.

## Features

The runner's `features-list` branch, https://github.com/iHiD/free-pascal-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/free-pascal-test-runner/pull/5, sits on `features-list` and adds `programs.executed_lines`.

- After the plain build, `bin/build-program.sh` builds a copy of `main.pas` with calls to a line tracer added as text, using fcl-passrc, Free Pascal's own parser, so every statement keeps its line.
  The build loads the tracer with `-Fa`, so `main.pas` needs no change to its uses clause.
- The program sends `@line_started` before each statement, and each time a `while` or `until` checks its condition.
  A line with several statements, or a loop or an `if` with its body on one line, sends its line once until a variable changes or another routine runs.
- It sends `@variable_changed` for the parameters, local variables and `Result` of the routine that is running, and for the global variables, by comparing each one's value with its value at the last line.
  Parameters are reported on the routine's first line, and a statement that assigns to a variable reports it even if the value is the same.
  Values are written as in Pascal, such as `'it''s'`, `true`, `[1, 2]` and `(Row: 0; Col: 3)`, and cut at 200 characters.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.
- If the traced copy doesn't build, the build tries a copy with lines only, then falls back to the plain program, and `@launched` leaves the feature out.
  A program in a mode without exceptions, such as `{$mode TP}`, runs untraced.

Only `main.pas` is traced. Objects' fields and variables changed through a pointer aren't reported.

The runner's `structured-errors` branch, https://github.com/iHiD/free-pascal-test-runner/pull/4, sits on `features-list` and adds `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` for each error from the compiler's `-vq` output, with the line, `file`, `start_column`, the message and `raw`.
  The type is the compiler's message number, such as `4001`.
  Messages numbered 2000 to 2999 come from the scanner and have the kind `syntax`, and the rest are `compile`.
  The events stop after the first syntax error.
- If an exception escapes the program, a replaced `ExceptProc` sends `@error_raised` with the kind `runtime`, the exception's class (such as `ERangeError`) and its message, then one `@error_frame_added` for each place in `main.pas` on its stack.
  `SysUtils` turns every run-time error into an exception, so this covers range checks, division by zero, access violations and failed assertions.
  Free Pascal's crash report then goes to error output.

On AArch64, a range check error or a division by zero has no line, and the caller of a function that raises is missing from the stack. A stack overflow hangs before any handler runs.

The runner's `stdout-per-line` branch, https://github.com/iHiD/free-pascal-test-runner/pull/3, sits on `features-list` and adds `programs.stdout_per_line`.

- The build loads a unit with `-Fa` that puts its own driver on `Output` and `StdOut`.
  Free Pascal calls the driver at the end of every `Write` and `WriteLn` statement, and the driver finds the line of `main.pas` that printed from the frames above it.
  Each statement sends one `@stdout_written` with that line, in place of writing to stdout.
- A print inside a function names the function's line.

A unit that replaces `Output` itself, such as `Crt`, sends its prints to plain stdout with no line.

All three branches write their events on file descriptor 9, which `bin/run-program.sh` opens on the calls pipe, and put the compiled units in `.worlds-units` in the program's folder.
