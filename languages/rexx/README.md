# Rexx

Rexx runs inside its test runner's image, `worlds/rexx-test-runner`, which has Regina Rexx 3.9.5.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/rexx-test-runner.
The image is built for x86-64 only, so on an Apple Silicon Mac it is built with `--platform linux/amd64` and runs emulated.
Emulated, the build takes about 0.15 seconds and a scenario about 0.09 seconds.

Rexx has no way to include one file in another.
So `bin/build-program.sh` writes `main.rexx` and every other `.rexx` file in the folder into one file, `.build/main.rexx`, as the runner's `bin/run.sh` does with a solution and its test library.
`main.rexx` comes first, so each of its lines keeps its number, and the script puts `exit 0` after it so the program doesn't run on into the libraries.
The build then checks that the file parses with `regina --compile`, and throws the tokenised file away.
`bin/run-program.sh` runs `regina .build/main.rexx` for each scenario.

A program is `main.rexx`, and it needs no line to load the world.
A world's functions keep their own names, such as `turn_left`, and Rexx ignores their case.
A function that does something is called with `call move`.
A function that says yes or no returns 1 or 0, as in `if can_move() then`.

## What a student would trip over

- `move()` on a line of its own makes the call, and then Rexx runs the empty string it returns as a shell command, which does nothing.
  `call move` is the way to write it.
- Rexx runs a routine that doesn't exist as a shell command.
  So `call moev` prints `/bin/sh: 1: MOEV: not found`, and the program carries on with no error and no line marked.
- If a program has its own `move:` label, Rexx uses it and ignores the world's, with no error.
- A program that ends in an unclosed comment or string takes the libraries into it, and Regina reports the error on the line where the comment or string starts.
- Regina reads `--` as the start of a comment that runs to the end of the line.

## How a call finds its line

Rexx sets the variable `SIGL` to the line of each `call` and each function call.
Each of a world's routines starts with `procedure expose sigl` and copies `SIGL` before it calls `exec_interop`, because that call sets `SIGL` again.
A call inside a statement written over several lines is reported on the statement's first line.
The routines' own variables are hidden from the program by `procedure`.

## Running and stopping

The program can't run any of the interop layer's code before its own first line, so `exec_interop` opens the pipes and sends `program_started` on the first call.
Regina keeps a stream open by its name, so the interop layer holds no variable for the pipes, and it tells the first call by the calls pipe's state being `UNKNOWN`.
A program that makes no calls sends nothing.

`exec_interop` stops the program with `exit`.
No `signal on` or `call on` trap catches an `exit`.

## Errors

Regina reports most syntax errors as `Error 64.1: [Syntax error at line 5]`, with no file name on that line.
It reports the other syntax errors and every run-time error as `Error 42 running ".build/main.rexx", line 5:`.
`error_line` in `config.json` reads both forms.
A syntax error stops the build, so no scenario runs.

## Features

The runner's `features-list` branch, https://github.com/iHiD/rexx-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
