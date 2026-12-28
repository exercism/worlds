# Cairo

Cairo runs inside its test runner's image, `worlds/cairo-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/cairo-test-runner.
`bin/build-program.sh` builds the folder once with `scarb build`, in about 4.4 seconds in the image emulated on a Mac, because the image is `linux/amd64` only.
Most of that is Scarb compiling Cairo's core library again.
`bin/run-program.sh` runs the built program for each scenario with `scarb execute`, in about 0.45 seconds.
The compiler's warnings come back at the start of each scenario's error output.

The folder holds `main.cairo`, the world's module, `interop.cairo` and `preprocess.sh`, with no Scarb package around them.
The build script makes a package named `program` inside the folder, with a copy of each Cairo file as a module.
A program can use Cairo's core library and no other package.

A program starts with `use crate::maze::*;`, with the world's name in place of `maze`, and its entry point is the function marked `#[executable]`.
Function names are the world's own, such as `move()` and `can_move()`.

## How a call reaches the engine

Cairo runs in its own virtual machine, and a program can't open a file or a pipe.
Under `scarb execute` a program can ask Scarb's `shell` oracle to run a command, and Scarb 2.14 allows that with no extra flag.
So `interop::exec` runs one command for each call: `echo` writes the call to the pipe in `INTEROP_CALLS`, and `head -n 1` reads the reply from the pipe in `INTEROP_REPLIES`.
Both commands are built into the oracle's shell, so a call starts no process.
The program opens each pipe again for every call, which works because the engine keeps both ends of each pipe open.

A runner that reads the program's output builds the package with the feature `calls_on_stdout`.
With it, `interop::exec` prints the call as a line that starts with `#worlds#`, and the oracle's command only reads the reply.
The runner's script passes the call to the pipe in order with the program's own events and prints.

Cairo has no variable that outlives a function, so the interop layer can't tell its first call from a later one, and it sends no `program_started`.
The engine doesn't need it.

## How a call finds its line

Cairo gives a function no way to learn the line it was called from, and a panic carries no line either.
So each of a world's functions has a twin that takes the line, such as `move_at(line: u32)`.
The build script runs `files/preprocess.sh` over its copy of the code before it builds.
The script rewrites `move()` on line 7 into `move_at(7)`.
If the compiler then reports anything, the build script also builds the code as it was written, so every error and warning shows the student's own text.
A program with an error or a warning is therefore built twice, which takes about 6.5 seconds emulated.

The script reads the code as text and not as Cairo:

- `maze::move()` is rewritten, and so is `move` in `use crate::maze::{move, turn_left};`.
- After `use crate::maze::move as go;`, `go()` calls the plain function and reports line 0.
- A call inside a string, such as `"move()"`, is rewritten too.
  Text after `//` is left alone.
- If the program defines its own `fn move()`, the script leaves that name alone, and Cairo uses the program's function with no error.

## Stopping

Cairo has no exit function, and a panic is the only way a program can stop early.
The runner's script reads a panic with the text `exit <code>` as the exit code to end with, and prints nothing for it.
So `interop::exec` stops the program with `panic!("exit 0")` after `done` and `panic!("exit 1")` after an error.
Cairo has no way to catch a panic, so the student's code can't stop that.
A student's own `panic!("exit 0")` ends the program with exit code 0 in the same way.

A compile error has the form `main.cairo:7:5`, and the engine marks its line.
Any other panic, such as an index that is out of bounds or a failed `assert!`, ends the program with exit code 1.
Scarb prints `error: Panicked with` and the reason on the standard output, with no line number, so the Output panel shows it and no line is marked.

A loop that never ends runs until the engine's 10 seconds are up.

## Features

The runner's `features-list` branch, https://github.com/iHiD/cairo-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

Each of the three features below sits on the runner's `executed-lines` branch, because each needs the traced copy of `main.cairo` or the `awk` filter that holds the tracer's state.
Cairo has no state that outlives a function, so the traced copy prints each event as a `#worlds#` line, and `bin/run-program.sh` keeps the current line of each frame, each variable's last value and the count of lines.
The build always reports the errors and warnings of the code as it was written, and a program that compiles with no warnings is built once.

The runner's `executed-lines` branch, https://github.com/iHiD/cairo-test-runner/pull/3, announces `programs.executed_lines`.

- `worlds_lines`, a small Rust tool built on the Cairo compiler's own parser, writes the traced copy, and keeps every line where it was.
- The program sends `@line_started` before each statement, and again for a loop's line each time it goes round.
  Statements on one line send the line once, unless a world call comes between them.
- It sends `@variable_changed` after each `let`, assignment and compound assignment, for parameters and for `for` variables, with the value's `Debug` text or `<value>`.
  After a method call on a variable or a `ref` argument, the variable is sent if its value changed.
- If the traced copy fails to compile, for example on a value that a method took, the build drops the value calls on the lines the compiler named and tries once more.
  If that fails too, `@launched` leaves out `programs.executed_lines`.
- After 10,000 lines the runner sends `@lines_stopped` and drops the later line and variable events.
  The program still prints them, so a very long loop runs slower than it would untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/cairo-test-runner/pull/4, announces `programs.structured_errors`.

- If the build fails, the runner reads the compiler's text and sends each error as `@error_raised` with its code as the type (such as `E0006`), `file`, `start_column`, `end_column` and `raw`.
- If `worlds_lines` couldn't parse `main.cairo`, only the first error is sent, with the kind `syntax`.
- If the program panics, the runner sends `@error_raised` with the kind `runtime`, the type `panic`, the panic's text and the tracer's current line, then one `@error_frame_added` for each function that was running.

The runner's `stdout-per-line` branch, https://github.com/iHiD/cairo-test-runner/pull/5, announces `programs.stdout_per_line`.

- `worlds_lines` turns each `println!` and `print!` in `main.cairo` into a call that sends the text with its line, so a print that a call returned into still names its own line.
- The runner sends each print as `@stdout_written` and prints it too, and the engine removes the printed copies from the plain output.
