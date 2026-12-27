# OCaml

OCaml runs inside its test runner's image, `worlds/ocaml-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/ocaml-test-runner.
`bin/build-program.sh` builds the folder once with `dune build ./main.exe`, in about a second, and leaves the program in the folder as `_build/default/main.exe`.
`bin/run-program.sh` runs that program for each scenario, in a few milliseconds.
The compiler's warnings come back at the start of each scenario's error output.

The folder is a dune project.
`files/dune` and `files/dune-project` describe it, so the runner's script needs to know nothing about the world.
A program can use the standard library and no other package.

A program starts with `open Maze`, with the world's name in place of `Maze`.
Function names are the world's own, such as `move ()` and `can_move ()`.
A program that defines its own `move` replaces the world's from that line on, as any OCaml definition does.

## How a call finds its line

OCaml has no way to pass the caller's line to a function, so `Interop.exec` reads the call stack and takes the nearest frame in `main.ml`.
The stack alone gives the wrong line for the last call in a function.
OCaml turns that call into a jump, so the function has no frame left, and the stack names the line that called the function.
So dune runs `files/keep_frames.ml` over `main.ml` before it compiles it.
`keep_frames.ml` wraps every call in `Interop.keep`, which the compiler can't see through, and each call then returns to the function that made it.

This has two costs:

- A function in `main.ml` that calls itself as its last step uses a little more of the stack each time.
  A loop written that way stops with `Stack_overflow` after tens of millions of rounds, long after the engine's 10 seconds if each round calls the world.
- A second file in the folder isn't rewritten, so a call from it reports the line of `main.ml` that led to it.

`keep_frames.ml` keeps every position in `main.ml`, so a compile error names the student's own line.
The engine marks that line from the compiler's `File "main.ml", line 5`.
If the build printed a warning, the engine marks the warning's line for a later exception, because the warning comes first in the output.

## Stopping the program

`Interop` stops the program with the runtime's own exit, after flushing every output channel.
It isn't an exception, so `try ... with _` in the student's code can't catch it, and no `at_exit` function runs.
`Interop` also turns on backtraces, so an exception that nothing catches prints the lines of `main.ml` it passed through.

## The editor

The playground's editor colours a comment from `(*` to the end of its line, so the later lines of a longer comment are coloured as code.

## Features

The runner's `features-list` branch, https://github.com/iHiD/ocaml-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
