# Dyalog APL

Dyalog APL runs inside its test runner's image, `worlds/dyalog-apl-test-runner`, which has the Dyalog 20.0 interpreter.
The runner's script is on the `run-program` branch of https://github.com/iHiD/dyalog-apl-test-runner.
`bin/run-program.sh` runs `dyalog -script main.apls` in the folder.
Nothing is built, so the runner has no `bin/build-program.sh`.
A scenario takes about 0.12 seconds in the image, which is built for x86-64 only and is emulated on an Apple Silicon Mac.

Dyalog's base image, `dyalog/dyalog:20.0`, is public, so the image builds with no licence key or secret.
Dyalog's licence covers what the interpreter may be used for, and a copy is in the image at `/opt/dyalog/LICENSE`.

## What a program looks like

A program is `Main.apln`, a namespace named `Main` with a function named `Main`.
`Main` can be a tradfn with no arguments, as in the starter, or a dfn, which is called with `⍬`.
The namespace sets `⎕PATH←'#.Maze'`, with the world's name in place of `Maze`, and that brings the world's functions into reach by name.
Names are in PascalCase, so `turn_left` is `TurnLeft`.
A function that takes no arguments is niladic, so a call is the name alone: `Move`.
A function that says yes or no returns 1 or 0, so `:If CanMove` works.
A function that returns nothing has a shy result of `⍬`, so it can also be called from a dfn as `_←Move`.

If a program defines its own `Move`, APL finds that one first and the world's is silently replaced.
`⎕PATH` belongs to the whole workspace, so a program that changes it again loses the world's functions.

## How a program is started

The engine writes `main.apls` and `Interop.apln` next to the student's file.
`main.apls` fixes `Interop.apln` and calls `Interop.Run`.
`Run` fixes every other `.apln` file in the folder, then `Main.apln`, sends `program_started`, and calls `Main.Main`.
A student who runs the program by hand needs the two pipes, so the engine's `test` command is the way to run it.

## How a call finds its line

`Interop.Exec` reads the call stack (`⎕XSI` and `⎕LC`) and takes the nearest function of the `Main` namespace.
`⎕LC` counts lines from the start of that function, and `54 ⎕ATX` gives the line of the source that the function starts on.
The sum is the line of `Main.apln`.
`Run` fixes the file's lines with one comment line in front, because `⎕FIX` counts lines from 0 and the engine counts from 1.
A function that the program makes at run time, with `⎕FX` or `⍎`, has no line in the file, and a call from it reports the line of the function that called it.
A call from a namespace other than `Main` reports line 0, unless a function of `Main` is below it on the stack.

## Errors

Dyalog checks very little when it fixes a namespace.
An unfinished dfn is found then, and `⎕FIX` prints `line(9,4) : error AC0008` with the line that the dfn starts on.
`Run` stops the program with exit code 1, and `error_line` in `config.json` tells the engine how to read that line.
While it fixes such a file, Dyalog runs the dfn's loose lines as statements.
`Interop.Exec` ignores a call that arrives before `Main.Main` starts, so those lines reach no world.

Most other mistakes, such as an unpaired parenthesis, a missing `:EndIf` or a name that doesn't exist, are found when the line runs.
So the program runs up to that line, and the calls before it still play.
`Run` sets `⎕TRAP` so that an error the program doesn't trap prints as the session shows it, with `Main.apln:7:` in front, and the program stops with exit code 1.
A program that traps its own errors with `:Trap` or a dfn guard keeps doing so.

## Stopping and output

The interop layer stops the program with `⎕OFF`, which a program can't trap.
`⎕←` writes to stdout.
Dyalog ends each line it writes to a redirected stdout with a carriage return, and the runner's script turns each one into a line feed.
`⍞←` writes to stderr.

## Features

The runner's `features-list` branch, https://github.com/iHiD/dyalog-apl-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.
