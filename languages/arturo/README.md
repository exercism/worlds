# Arturo

Arturo runs inside its test runner's image, `worlds/arturo-test-runner`, which has Arturo 0.11.0.
On the runner's `run-program` branch, the image is built for x86-64 only, so on an Apple silicon Mac it runs emulated.
From the `executed-lines` branch on, the image builds Arturo from source for the machine's own architecture.
The runner's `bin/run-program.sh` is on the `run-program` branch of https://github.com/iHiD/arturo-test-runner.
It runs `arturo main.art`, with the replies pipe as the program's standard input.
Nothing is built, and a scenario takes about 0.14 seconds emulated.

A program is `main.art`, and it starts with `import.force ./"maze"!`, with the world's file name in place of `maze`.
A world's file name uses hyphens, so the Space Invaders library is `space-invaders.art`.
The `!` is needed: Arturo reads a whole file before it runs any of it, and the `!` makes it run the import before it reads the lines below.
Without it, Arturo doesn't yet know that `turnLeft` is a function when it reads the rest of the file, and never calls it.
The `.force` is needed because Arturo has its own `move`, which moves a file, and a plain `import` refuses to replace it.
So a program can't use Arturo's own `move`.

Names are in camel case, so `turn_left` is `turnLeft`.
A function that returns a boolean ends in `?` and loses a leading `is`, so `can_move` is `canMove?` and `is_alien_above` is `alienAbove?`.
A program that defines its own `move` replaces the world's function without an error.

## How a call finds its line

Arturo gives a function no way to ask for the line that called it.
It does put the line it is running in every error.
It moves to a new line only when it runs code that it read from a file, and a block made from a string has no lines.
So the body of `execInterop`, and of each of a world's functions, is a string turned into a block with `to :block`.
`execInterop` throws an error and catches it, and the text of that error has the line of the student's code that made the call.
This rests on how Arturo 0.11.0 tracks lines, which its documentation doesn't promise.
If a later version changes it, every call will report the line of `interop.art` or line 0.

A call made from a block that the student builds from a string, such as `do "move"`, reports the line of the code that runs the block.

## Pipes

Arturo reads a file whole, so it can't read one reply from a pipe that stays open.
The runner's script gives the program the replies pipe as its standard input, and `execInterop` reads each reply with `input`.
So a program can't read from standard input, and a program that calls `input` takes a reply meant for the interop layer.
`execInterop` opens the calls pipe, appends one line and closes it, for each call.

## Stopping and errors

`execInterop` stops the program with `exit` when the scenario is complete, and with `panic.unstyled.code: 1 ""` when a call fails.
A `try` in the student's code can't catch either.
The `panic` prints one empty line, so a run that ends on a failed call has an extra empty line at the end of its output.

Arturo prints an error as a box, with `File: main.art` and `Line: 5` on two lines.
`error_line` in `config.json` gives the engine that form, so a syntax error or an error at run time is marked on its line.
The box is drawn with Unicode line characters, and the Output panel shows them as they are.

A program can use what comes with Arturo.
It can't install a package, because the container has no network.
The image also holds the `unitt` and `artcism` packages that the test runner uses.

The playground's editor colours `function`, `if`, `loop` and the other words in `config.json` as keywords.

## Features

The runner's `features-list` branch, https://github.com/iHiD/arturo-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

All three of the features below come from one patch to Arturo's VM, `arturo/worlds.patch` on the `executed-lines` branch, which the image builds Arturo with.
Each kind of event has its own environment variable, which `bin/run-program.sh` sets.

The runner's `executed-lines` branch, https://github.com/iHiD/arturo-test-runner/pull/3, announces `programs.executed_lines`.

- The compiler puts an opcode with the line before each statement that starts a new line, and the VM sends `@line_started` when it runs one from `main.art`.
  It doesn't send the same line twice in a row unless a call, a print or a change came between.
- Assignments, loop variables and in-place changes such as `'xs ++ 3` send `@variable_changed`, with the value as Arturo writes it in code.
  An in-place change is sent at the next statement, and a function's own value is not sent.
- A function's parameters are sent on its first line.
- Variables set by the interop layer, the world's functions and the keys of a dictionary are not sent, because that code has no lines in `main.art`.
- After 10,000 lines the program sends `@lines_stopped` and carries on.

The runner's `structured-errors` branch, https://github.com/iHiD/arturo-test-runner/pull/4, sits on `executed-lines` and announces `programs.structured_errors`.

- An error that stops the program sends `@error_raised` with the kind `syntax` for a `Syntax Error` and `runtime` for the rest, Arturo's label as the type (such as `Arithmetic Error`), the line, the message and `file`.
- The patch keeps its own stack of calls to user functions, so a runtime error sends one `@error_frame_added` for each place in `main.art` that was running, innermost first.
- A syntax error stops the run before anything runs, and has no frames.
- A failed world call ends the program with `panic.unstyled`, which sends no error.

The runner's `stdout-per-line` branch, https://github.com/iHiD/arturo-test-runner/pull/5, sits on `executed-lines` and announces `programs.stdout_per_line`.

- `print`, `print.lines` and `prints` send their text as `@stdout_written` with the line that printed it, and write nothing to stdout.
- The message of `panic.unstyled` still goes to stdout.
