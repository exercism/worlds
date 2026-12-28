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
Events, which get no reply, wait in a buffer and go out with the next call, or when the program ends.
The interop layer replaces `quit`, so a program that quits sends them too.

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
A runner can replace `interop/report`, which writes the error to stderr.
A program that ends without calling `quit` exits with code 0.

## Features

The runner's `features-list` branch, https://github.com/iHiD/red-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

A runner names its own Red files in `INTEROP_SCRIPTS`, separated by spaces, and the interop layer loads them before it runs `main.red`.
A runner's file can replace `interop/evaluate`, which runs the program, and `interop/report`.
The interop layer's functions and the world's functions start with `[no-trace]`, so a tracer sees none of their code.

The three feature branches below each add one file in the runner's `program/` folder and name it in `INTEROP_SCRIPTS`.

The runner's `executed-lines` branch, https://github.com/iHiD/red-test-runner/pull/3, announces `programs.executed_lines`.

- `program/lines.red` runs `main.red` with Red's own tracer, `do/trace`, which calls it before each value is evaluated, after each assignment, and as each function starts and ends.
  The interop layer's table of every value's line names the line of each value.
- A line is sent when the first value on it runs.
  It is sent again when it runs again after something else has happened, such as a world call or another line, so `loop 2 [move]` sends its line before each move.
- A function's body is a copy of the block in `main.red`, so the tracer replaces `func`, `function`, `does` and `has` to match each copy with its original.
- A function's parameters are sent with its first line.
  A change made by a function's result, such as `total: walk 2`, is sent with the calling line, after the function's lines.
- Values are written as `mold` writes them, such as `"abc"` and `[1 2]`.
  `foreach`, `repeat` and other loops set their words without an assignment, so those words aren't sent.
- After 10,000 lines the program sends `@lines_stopped`.
- A traced line takes about 0.45 ms under emulation.

The runner's `structured-errors` branch, https://github.com/iHiD/red-test-runner/pull/4, announces `programs.structured_errors`.

- `program/errors.red` sends the error that stops the program as `@error_raised`, then `@error_frame_added`.
- A syntax error, or a file with no `Red [...]` header, is of the kind `syntax`, with the lexer's line.
  Any other error is of the kind `runtime`, with Red's own type, such as `math/zero-divide`.
- With line tracing, the error has the tracer's line and one frame for each function that was running, innermost first.
  Without it, the error has one frame with no function.

The runner's `stdout-per-line` branch, https://github.com/iHiD/red-test-runner/pull/5, announces `programs.stdout_per_line`.
It sits on `executed-lines`, because the line comes from the tracer.

- `program/stdout.red` replaces `print`, `prin` and `probe`, and sends each print as `@stdout_written` with the tracer's current line.
- Text written another way, such as with `write`, still goes to stdout, with no line.
