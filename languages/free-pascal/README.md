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
