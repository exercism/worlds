# V

V runs inside its test runner's image, `worlds/vlang-test-runner`, which has V 0.5.2 and compiles through C with TinyCC.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/vlang-test-runner.
`bin/build-program.sh` builds the folder once, in about 2.2 seconds, and leaves the program in the folder as `.build/program`.
`bin/run-program.sh` runs that program for each scenario, in about 0.1 seconds.
Both times were measured on a Mac, where the image is emulated.
The compiler's warnings come back at the start of each scenario's error output.
A program can use V's standard library and no other packages.

The image is `linux/amd64` only, because the Dockerfile downloads V's x86-64 release.
On an ARM Mac, `docker build` needs `--platform linux/amd64`.

## The modules

In V a folder is a module, so the world's library and the interop layer are each a folder next to `main.v`.
The library is `maze/maze.v`, with the world's name in place of `maze`, and the interop layer is `interop/interop.v`.
Both are listed in `config.json`, the interop layer under `extra`, because a file in `files/` can't go in a folder of its own.

A program starts with `import maze`, and its entry point is `fn main()`.
Each call names the world: `maze.move()`.
Function names are the world's own, such as `maze.turn_left()` and `maze.can_move()`.
A program's own `move` and the world's `maze.move` are different names, so neither replaces the other.
The library template adds an underscore to a function or argument named after a V keyword.
No function in the two worlds needs one.

## How a call finds its line

V gives a function no way to learn the line it was called from.
`@LINE` is the line it is written on, and V has no default arguments that a call site fills in.
So each of a world's functions has a twin that takes the line, such as `maze.move_at(line int)`.
The build script first builds the code as the student wrote it, so every error and warning shows the student's own text.
Then it copies the code to `.build/src`, compiles `preprocess/preprocess.v`, runs it over the copy and builds again.
The preprocessor rewrites `maze.move()` on line 7 into `maze.move_at(7)`.
Every line keeps its number.

The preprocessor reads the code with V's own scanner, the `v.scanner` module of the standard library.
So it leaves comments and strings alone, and it rewrites a call inside a string's `${}`.
It reads the names of the twins from the modules in the folder, and it follows a file's imports, so it also rewrites these:

- `m.move()` after `import maze as m`.
- `move()` after `import maze { move }`.

It rewrites every `.v` file next to `main.v`.
These calls report line 0:

- A call through a function value, as in `step := maze.move` and `step()`.
- A call in a module of the student's own, in its own folder.
- A call in a program that a student builds by hand with `v .`, without the preprocessor.

Compiling the preprocessor takes about 0.9 seconds of the build, and each of the two builds of the program about 0.65 seconds.

## Starting and stopping the program

The interop layer opens the pipes and sends `program_started` from its `init` function, which V runs before `main` in every program that imports the world.
`interop.exec` stops the program with C's `_exit`.
Nothing in the student's code can catch that, and none of its `defer` blocks or `at_exit` functions run.

The interop layer makes one call at a time and has no lock, so a program calls the world from one thread.

## Errors

A compile error has the form `main.v:5:9: error:`, and the engine marks its line.
The build uses `-g`, so a `panic` in the student's code prints `file: ./main.v:5`, and the engine marks that line too.
A panic from V's own code, such as an index that is out of range, names a file of V's and gets no line.
A crash from a signal, such as reading through a `nil` pointer, gets no line either.

A warning has the form `main.v:5:6: warning:`, which the engine's shared forms would read as an error's line.
So `error_line` in `config.json` matches the whole output: it finds the first compile error or panic, and gives no line when there is neither.

After a panic V tries to run `addr2line` for each frame of the backtrace.
The image doesn't have it, so the output has a line `/bin/sh: 1: addr2line: not found` before each frame.

## Features

The runner's `features-list` branch, https://github.com/iHiD/vlang-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.
