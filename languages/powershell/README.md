# PowerShell

PowerShell runs inside its test runner's image, `worlds/powershell-test-runner`, which has PowerShell 7.5.0 on .NET 9.
The runner's script is on the `run-program` branch of https://github.com/iHiD/powershell-test-runner.
`bin/run-program.sh` runs `pwsh -NoProfile -File main.ps1`, with no build script, because PowerShell is interpreted.

A scenario takes about 1.7 seconds on a Mac, where the image is emulated because the runner's base image is built for x86-64 only.
About 1.35 seconds of that is `pwsh` starting, before it reads any of the program.
The engine gives each scenario 10 seconds, so a program has about 8 of them here.
Nothing has been timed on a real x86-64 machine.

## What a program looks like

A program is `main.ps1`.
It starts with `. $PSScriptRoot/maze.ps1`, with the world's name in place of `maze`, which loads the world's functions into the program.
Names use hyphens, as PowerShell's own commands do, so `turn_left` is `turn-left` and the Space Invaders library is `space-invaders.ps1`.
PowerShell ignores case in names, so `Turn-Left` is the same call.
A function that returns a boolean goes in brackets where it is used as a condition, as in `if (can-move) { move }`.

PowerShell runs an alias before a function with the same name, and it has an alias `move` for `Move-Item`.
So the library removes any alias that has the name of one of the world's functions.

If a program defines its own `move` after the first line, PowerShell uses the program's from then on and says nothing.

## How a call finds its line

`ExecInterop` reads the call stack with `Get-PSCallStack` and takes the line of the nearest frame that is in `main.ps1`.
A call inside a function reports the line it is written on, so `function walk { move }` reports the line of that `move`.

## How the program stops

The interop layer stops the program with `[Environment]::Exit`.
A `try` can't catch it, and no `finally` block runs after it.

## Errors

PowerShell parses the whole file before it runs any of it, so a syntax error stops every scenario before the first call.
An error has the form `main.ps1:5`, which the engine already reads.

PowerShell 7.5.0 prints nothing at all for a syntax error that it finds at the end of the file, such as the missing `)` in `if (can-move { move }`.
The run stops with exit code 1, and the student sees no message and no line.
A missing `}` is reported on the line of its `{`.

By default PowerShell prints most run-time errors and carries on with the next line.
The interop layer sets `$ErrorActionPreference = 'Stop'`, so that the program stops at its first error and the engine marks that line.
A program can set it back to `'Continue'`.

The runner's script sets `TERM=dumb`, which keeps colour codes out of PowerShell's error messages.

## Features

The runner's `features-list` branch, https://github.com/iHiD/powershell-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.
