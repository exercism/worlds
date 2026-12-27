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

The runner's `executed-lines` branch, https://github.com/iHiD/powershell-test-runner/pull/3, sits on `features-list` and also announces `programs.executed_lines`.

- Before each line of `main.ps1` runs, the runner sends `@line_started`.
- Before the next line starts, it sends `@variable_changed` for each variable the last line changed, cut to 100 characters.
- A function's parameters are sent on the line it starts on, and a function's last line is sent when PowerShell stops on its closing `}`.
- After 10,000 lines the runner sends `@lines_stopped`, and the program carries on without being traced.

`program/trace-lines.ps1` puts a breakpoint with an action on every line of `main.ps1`, then dot-sources it, so the output and the errors are unchanged.
The variables are the names `main.ps1` uses, as each line sees them.
PowerShell stops on a `foreach` or `for` line only once, so the runner sends it again each time the body starts over.
Lines that only open or close a block, such as `} else {`, aren't sent.
On a Mac, where the image is emulated, a 10,000-line trace takes about 2.1 seconds, and setting up the trace adds about 0.35 seconds to PowerShell's start of about 1.4 seconds.

The runner's `structured-errors` branch, https://github.com/iHiD/powershell-test-runner/pull/4, sits on `features-list` and also announces `programs.structured_errors`.

- If `main.ps1` doesn't parse, the runner sends `@error_raised` for each problem, with the kind `syntax`, the type `ParseError`, the place, and `raw`.
- If the program stops with an error that nothing catches, it sends `@error_raised` with the kind `runtime`, then one `@error_frame_added` for each place in `main.ps1` that was running.
- The type is the exception's class, or the class of the .NET exception PowerShell wrapped, such as `DivideByZeroException`, and the columns are the part PowerShell underlines.

The syntax errors that PowerShell prints nothing for, such as a missing `)` at the end of the file, are still sent.

The runner's `stdout-per-line` branch, https://github.com/iHiD/powershell-test-runner/pull/5, sits on `features-list` and also announces `programs.stdout_per_line`.

- Each thing the program outputs reaches the engine as `@stdout_written`, with the line of `main.ps1` that output it and the text, in order with the world's calls.
- A print inside a function names the line in the function.
- The text goes to the pipe in place of the program's output.

`program/stdout-per-line.ps1` dot-sources `main.ps1` into a `ForEach-Object`, and formats each object with `Out-String`.
`Write-Host` gets a function of the same name in its place.
A write to `[Console]` and a subprocess's output still go to the program's output.
