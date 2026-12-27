# Standard ML

Standard ML runs inside its test runner's image, `worlds/sml-test-runner`, which has Poly/ML 5.9.2.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/sml-test-runner.
`bin/build-program.sh` loads the library files, compiles `main.sml` without running it, and saves the result in the folder as `.build/program`, in about 0.06 seconds.
`bin/run-program.sh` loads that file and runs the program for each scenario, in about 0.03 seconds.
A compiler warning comes back at the start of each scenario's error output.

A program starts with `open Maze`, with the world's name in place of `Maze`, such as `open SpaceInvaders`.
Function names are camelCase, such as `move ()`, `turnLeft ()` and `canMove ()`.
A program that defines its own `move` replaces the world's from that line on, as any Standard ML definition does.

## A program is declarations

Poly/ML runs each declaration of a file as it compiles it, so the build puts `main.sml` inside a functor, which is compiled and not run.
Each scenario applies the functor.
Two things follow:

- The code that does the work goes in a declaration, such as `val () = move ()`.
  A bare expression at the top of the file, such as `move ();`, is a compile error.
- `main.sml` can declare values, functions, types, exceptions and structures.
  A `signature` or `functor` declaration is a compile error, because neither can go inside a functor.

## How a call finds its line

The build compiles `main.sml` with Poly/ML's debugging on.
Poly/ML then keeps a record of every function of `main.sml` that is running, with the line each has reached.
`Interop.exec` reads the record with `PolyML.DebuggerInterface.debugState` and takes the newest entry.
So nothing is rewritten, and a call that is the last thing a function does still has its own line.
A function passed as a value, as in `List.app (fn step => step ()) [move, move]`, reports the line that calls it.
In `List.app move [(), ()]`, nothing in `main.sml` calls `move`, so the call reports the last line that `main.sml` reached before it.
That is the line where the expression around the `List.app` starts, which can be an earlier line than the `List.app` itself.

## Errors

A compile error has the form `main.sml:5: error:`, and the engine marks its line.
If an exception ends the program, the runner prints `main.sml:5: Exception- Div raised` to stderr, and the engine marks that line.
The line is the one that a function of `main.sml` had reached when the exception left it.
An exception from a built-in function that is raised outside every function, such as `val first = hd []` at the top of the file, has no line.
If the build printed a warning, the engine marks the warning's line for a later exception, because the warning comes first in the output.

## Stopping the program

`Interop` stops the program with `OS.Process.terminate`, after flushing stdout.
It raises nothing, so `handle _` in the student's code can't catch it, and no `OS.Process.atExit` function runs.
`Interop` opens the pipes on the first call, because the build loads `interop.sml` and has no pipes.

## The editor

The playground's editor colours a comment from `(*` to the end of its line, so the later lines of a longer comment are coloured as code.

## Features

The runner's `features-list` branch, https://github.com/iHiD/sml-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.
