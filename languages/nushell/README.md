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

The three feature branches below each change how `bin/run-program.sh` starts `nu`.
Together, the runner runs `nu -c` with a `use` of each feature's file, then `source` of `main.nu` (or its traced copy) inside `try`.

The runner's `executed-lines` branch, https://github.com/iHiD/nushell-test-runner/pull/3, announces `programs.executed_lines`.

- `program-support/trace.nu` writes a traced copy of `main.nu`, using Nushell's own `ast --json`.
  It puts `__wl <line>;` before each statement and `; __wv <line> "x" $x` after each `let`, `mut` and assignment, on the statement's own line, so no line moves.
- The program sends `@line_started` before each statement, and `@variable_changed` after each `let`, `mut` and assignment.
  Several statements on one line, such as `turn-left; walk 2`, send one `@line_started`.
- A command's parameters, a closure's parameters and a `for` variable are sent at the start of the body, on the line where the body starts.
  A change made by a command's result is sent with the line that called it, after the command's lines.
- Values are written as `to nuon` writes them: `4`, `"abc"`, `[2, 4]`, `{a: 1}`.
  A closure is written as its code.
- After 10,000 lines the program sends `@lines_stopped` and no more lines or variables.
- A `while` condition is sent once, with the loop's first line.
- If `main.nu` doesn't parse, or the traced copy doesn't, the program runs as it is and `@launched` leaves out `programs.executed_lines`.
- Nushell's warnings, and its error text on stderr, show the traced copy's code.

The runner's `structured-errors` branch, https://github.com/iHiD/nushell-test-runner/pull/4, announces `programs.structured_errors`.

- `program-support/check.nu` checks `main.nu` with `nu-check` before it runs.
  If it doesn't parse, it sends one `@error_raised` with the code (such as `nu::parser::unexpected_eof`), the message, the line, `file`, `start_column`, and where the error ends.
  A code that means the code can't be read is of the kind `syntax`, and every other parser code, such as `nu::parser::type_mismatch`, is of the kind `compile`.
- The program runs inside `try`.
  A run-time error is sent as `@error_raised` of the kind `runtime`, with the code (such as `nu::shell::division_by_zero`), the message and the columns.
  One `@error_frame_added` follows for each place that led to it, innermost first, each naming the command that was running there.
- `NU_BACKTRACE=1` gives those places, but it also changes the message of an error that a program catches itself after it passed through a command, to "oops".
  So a program with `try` in it runs without it, and its errors have one frame.
- Once the branches are combined, an error in the traced copy is sent with the columns of the student's own `main.nu`.

The runner's `stdout-per-line` branch, https://github.com/iHiD/nushell-test-runner/pull/5, announces `programs.stdout_per_line`.

- `program-support/worlds_stdout.nu` replaces `print`.
  Each print sends `@stdout_written` with the text the built-in `print` would write, in place of writing it.
- The line comes from the place Nushell gives the replacement's rest argument, which is the call's place, so a print inside a command has its own line.
  A print from the world's library has no line.
- `print --stderr` still writes to stderr, and the value of the program's last line still reaches stdout with no line.
