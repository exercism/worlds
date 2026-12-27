# SNOBOL4

SNOBOL4 runs inside its test runner's image, `worlds/snobol4-test-runner`, which has CSNOBOL4 2.3.5+ on Alpine Linux.
The runner's script is on the `run-program` branch of https://github.com/iHiD/snobol4-test-runner.
CSNOBOL4 compiles a program in memory each time it starts, so the runner has no build script.
`bin/run-program.sh` runs `snobol4 -b main.sno` for each scenario, in about 0.02 seconds.
The image is 10 MB, and it was built here for arm64 from the fork's own Dockerfile.

A program is `main.sno`.
Its first line is `-INCLUDE 'maze.sno'`, with the world's name in place of `maze`, and its last line is `END`.
A world's functions keep their own names, such as `turn_left()`.
CSNOBOL4 folds names to upper case, so `TURN_LEFT()` is the same function.
A function that does something is a statement of its own, such as `        move()`.
A function that says yes or no succeeds or fails, as a SNOBOL4 predicate does, so the statement goes on with a goto: `        can_move()  :S(step)F(turn)`.

## What a student would trip over

- A statement with no label starts with a space, and a statement that starts in the first column is read as a label.
- SNOBOL4 has one set of labels for the whole program, and every variable is global.
  A world's library uses a label for each function and one more that ends in `_end`, such as `move` and `move_end`.
  The interop layer's labels and variables all start with `exec_interop` or `interop_`.
- If a program has its own label `move`, it doesn't compile, and CSNOBOL4 reports `Previously defined label` on that line.
- If a program calls `DEFINE('move()', 'my_move')`, its function replaces the world's with no error.
- A program with no `-INCLUDE` line stops at its first call with `Undefined function or operation`.
- The playground's editor colours everything after a `*` as a comment, so the rest of a line with a multiplication or an unevaluated expression in it looks like one.

## How a call finds its line

CSNOBOL4 keeps the line and the file of the statement that ran last in `&LASTLINE` and `&LASTFILE`.
In the first statement of a function, they name the statement that made the call.
Each of a world's functions is one statement, and it passes both to `exec_interop`.
If one statement makes two calls, such as `        turn_left() move()`, the statement that ran last before the second call is in `interop.sno`.
`exec_interop` sees its own file's name and keeps the line of the call before.
A call inside a statement written over several lines is reported on the statement's first line.

## Running and stopping

The `-INCLUDE` line runs the interop layer's first statements before the program's own.
They attach the two pipes to the variables `interop_calls` and `interop_replies` on free I/O units, send `program_started`, and read the engine's reply.
The calls pipe is opened with the `W` option, so each line is written at once.

`exec_interop` stops the program with a goto to `END`, after setting `&CODE` to 1 for an error.
CSNOBOL4 runs a program's `SETEXIT` trap at `END` as well as on an error, so `exec_interop` clears the trap first.
Nothing else in a program can catch the stop.

## Errors

CSNOBOL4 reports a compile error as `main.sno:5: *** Improperly terminated statement`, and a run-time error as `main.sno:5: Error 2 in statement 45 at level 0`.
The engine reads the line from both.
A program with a compile error doesn't run, so it makes no calls.
CSNOBOL4 reads the next line before it ends a statement, to see whether that line continues it.
So it reports a mistake at the end of a statement, such as a missing `)`, on the line after it.

## Features

The runner's `features-list` branch, https://github.com/iHiD/snobol4-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.
