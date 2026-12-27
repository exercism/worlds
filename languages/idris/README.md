# Idris

Idris runs inside its test runner's image, `worlds/idris-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/idris-test-runner.
`bin/build-program.sh` builds `Main.idr` once with `idris2`, and leaves the program in the folder as `build/exec/program`.
`bin/run-program.sh` runs that program for each scenario.
The build can use Idris's `base` and `contrib` packages.
The image is built for x86-64 only, so on an Apple Silicon Mac it is built with `docker build --platform linux/amd64` and runs under emulation.

A program is the module `Main`, and it starts with `import Maze`, with the world's name in place of `Maze`.
Each of a world's functions is an `IO` action with a camelCase name, such as `turnLeft`, which is an `IO ()`, and `canMove`, which is an `IO Bool`.

## How a call gets its line

Idris has no call stack to read, so each of a world's functions is a macro.
A macro runs in the compiler at the place where the student's code names it, and `getFC` gives it that place.
`move` on line 7 becomes `Maze.moveAt 7`, and `moveAt` is the ordinary function that makes the call through `Interop.exec`.
`Interop.atLine` holds that step for every macro.
The student's file needs no `%language ElabReflection` line.

Three things follow from the macros:

- The compiler shows a macro's type as `Elab a`, and its error messages name `moveAt` where the student wrote `move`.
- In `let step = move`, the line is the line of the `let`, each time `step` runs.
- The library exports `Interop` and `Language.Reflection` to the program, because a macro only runs where both can be seen.
  So the program can see their names, such as `Name`, `Mode`, `check` and `exec`.
  If a program imports another module that has one of those names, such as `Mode` in `System.File`, it writes the name in full.

A program that defines its own `move` at the top level will not compile, because `move` could mean either one.
The error names the line that uses it.

## Stopping the program

Idris runs no code when a module loads, so the interop layer opens the pipes and sends `program_started` on the first call.
One mutex guards both pipes, so calls from several threads take turns.

`Interop.exec` stops the program with `exitWith`, after flushing its output.
`exitWith` throws nothing, so no code of the student's runs after it and none can catch it.

## Errors

A compile error has the form `Main:8:14--8:21`, and `error_line` in `config.json` reads its line.
After a syntax error, the compiler also prints `Undefined name unsafePerformIO` for a place it calls `(Interactive)`, which says nothing about the student's code.

Idris checks that `main` covers every input and stops the build if it doesn't, so a run-time crash needs a function marked `partial`.
Such a crash prints `ERROR: Unhandled input for Main.crash at Main:7:1--7:26` to the program's output, with the line where the function is defined, and the engine marks no line for it.

## Features

The runner's `features-list` branch, https://github.com/iHiD/idris-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.
