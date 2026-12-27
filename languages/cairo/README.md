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
