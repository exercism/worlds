# Nushell

Nushell runs inside its test runner's image, `worlds/nushell-test-runner`, which has Nushell 0.114.1.
The runner's script is on the `run-program` branch of https://github.com/iHiD/nushell-test-runner.
`bin/run-program.sh` runs `nu main.nu`, with no build script, because Nushell is interpreted.
A scenario takes about 0.16 seconds on a Mac, where the image is emulated because the runner's Dockerfile downloads the x86-64 build of Nushell.
About 0.09 seconds of that is Nushell starting.

The Nushell track is inactive and has `"test_runner": false` in its config.
Its test runner repo has a working `bin/run.sh` and an image that builds.

## What a program looks like

A program is `main.nu`.
It starts with `use maze.nu *`, with the world's name in place of `maze`.
Names use hyphens, as Nushell's own commands do, so `turn_left` is `turn-left` and the Space Invaders library is `space-invaders.nu`.
A function that returns a boolean goes in brackets where it is used as a condition, as in `if (can-move) { move }`.

If a program defines its own `move`, anywhere in the file, Nushell uses the program's for the whole file and says nothing.

## How a call reaches the engine

Nushell has no way to keep a file open between two commands.
So `interop exec` opens the calls pipe, writes one line with `save --append` and closes it, then opens the replies pipe and reads one line.
This works because the engine keeps both pipes open for reading and writing for the whole run.

Calls made at the same time, as in `1..3 | par-each {|_| move }`, can each take the other's reply.

The interop layer stops the program with `exit`, which `try` can't catch.

## How a call finds its line

Nushell gives a command no direct way to learn where it was called from.
It does give a missing optional argument the place of the call, as a position counted in bytes across every file Nushell has read.
So each of a world's functions takes an optional `at` that a program leaves out, and reads the position with `metadata $at`.
`interop exec` finds the file that holds the position with `view files`, and counts the lines of `main.nu` before it.
Nushell's documentation doesn't promise this, so a new version of Nushell needs the examples run again.

- A call from a file other than `main.nu` reports line 0.
- A call inside a command or a closure reports the line it is written on, so `def walk [] { move }` reports the line of that `move`.
- A program can't pass a value as `at`, because its type is `nothing`.

## Errors

Nushell parses the whole file before it runs any of it, so a syntax error stops every scenario before the first call.
An error has the form `main.nu:5:17`, which the engine already reads.
Nushell reports an unclosed bracket where it stopped reading, which can be the last line of the file.
Nushell treats a name that no command has as a program to run, so a misspelt `moove` is an error only when its line runs.
An error that names two places in the code is marked on the first one Nushell prints.

## Features

The runner's `features-list` branch, https://github.com/iHiD/nushell-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.
