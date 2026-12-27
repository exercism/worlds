# Red

Red runs inside its test runner's image, `worlds/red-test-runner`, which has the Red 0.6.6 console built without the GUI.
The runner's script is on the `run-program` branch of https://github.com/iHiD/red-test-runner.
`bin/run-program.sh` runs `red run.red` for each scenario, with the replies pipe as the program's stdin.
The console interprets the code, so nothing is built.
A scenario takes about 0.2 seconds, most of it Red starting, measured under emulation on an Apple Silicon Mac, because Red for Linux is a 32-bit x86 program.

A program is `main.red`.
It starts with a `Red [...]` header and loads the world's functions with `do %maze.red`, with the world's name in place of `maze`.
Names use hyphens, such as `turn-left`.
A function that says yes or no ends in `?` and drops a leading `is`, so `can_move` is `can-move?` and `is_alien_above` is `alien-above?`.
Red has its own `move`, which moves values between series, and the maze's `move` replaces it for the whole program.

## How the pipes are used

Red 0.6.6 has no way to keep a file open, and `read` fails on a named pipe.
So the interop layer sends each call with `write/append`, which opens the calls pipe, writes one line and closes it.
That relies on the engine holding the pipe open.
The replies arrive on stdin, and the interop layer reads each one with Red's own `ask`.
A program's own `input` or `ask` would take a reply, so the interop layer replaces both, and each gives an empty string.

## How a call finds its line

Red keeps no line numbers once code is loaded.
`files/run.red` is what the runner starts, and it calls `interop/run`, which loads `main.red` with `transcode/trace`.
The lexer reports the line of each value as it loads it, and the interop layer keeps the line of every value in the file.
Each of a world's functions takes the line with a refinement, as in `move/at 7`.
The last line of the library, `interop/track [...]`, binds each use of a world's function in `main.red` to a copy of the function that passes its line.
The words in `main.red` stay as the student wrote them, so `move` on line 7 still prints as `move`.

- A word keeps its line when it is passed around, so `foreach step [move turn-left] [do step]` reports the line of the block, and `go: :move` followed by `go` reports the line of `:move`.
- A call from code that `main.red` loads from another file, or builds from a string, reports line 0.
- A call inside a map literal, `#[...]`, reports line 0.
- If a program sets a world's name itself, as in `move: func [...]`, the program's function replaces the world's with no error.
  The interop layer then leaves that name alone, so a call to the world's function kept under another name reports line 0.
- The preprocessor doesn't run, so `#include`, `#if` and macros in `main.red` aren't expanded.

## Errors and stopping

Red prints errors to stdout and gives them no line.
The interop layer catches an error that the program doesn't, prints it to stderr and ends the program with exit code 1.
For a syntax error it prints Red's message, which has the line, as in `*** Syntax Error: (line 7) invalid integer at 12abc`.
For a run-time error it looks for the error's code among the values of `main.red`, and adds `*** Line : 9` when it finds it.
That is the line where the failing expression starts.
An error inside a function is found by comparing code, so if two functions end with the same code, an error there has no line.
An uncaught `throw` has no line.
`error_line` in `config.json` reads both forms.

The interop layer stops the program with `quit/return`, which `try`, `try/all` and `catch` can't stop.
A program that ends without calling `quit` exits with code 0.

## Features

The runner's `features-list` branch, https://github.com/iHiD/red-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
