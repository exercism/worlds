# CFML

CFML runs inside its test runner's image, `worlds/cfml-test-runner`.
The runner's script is `bin/run-program.sh` on the `run-program` branch of https://github.com/iHiD/cfml-test-runner.
The runner has no build script.

The test runner runs CFML with BoxLang's command line tool, on a JVM, and has no Lucee or CommandBox.
The student's program is a script file, `main.cfs`, and the script runs `boxlang main.cfs`.
BoxLang compiles a file to JVM classes when it loads it, and keeps the classes in its home folder.
The script puts that home folder in `/solution/.boxlang`, so the first scenario compiles the program and the later scenarios reuse the classes.
BoxLang's `compile` command was tried as a build step: it took about 1.7 seconds, and the program it wrote started no faster than one with saved classes.

A scenario takes about 1.5 seconds, and about 2 seconds the first time, nearly all of it the JVM and BoxLang starting.
The image is `linux/amd64` only, so these times are emulated on an ARM Mac.
The script points the JVM at a hosts file of its own.
Without that, each run waited 66 seconds on a name lookup in a container with no network.

A world's functions are global functions with camelCase names, such as `turnLeft()`, and the student's file loads them with `include "maze.cfs";`.
CFML ignores case in names, so `TurnLeft()` works too.
A program that defines its own `move()` gets no error, and the world's function replaces it when the `include` line runs.

The interop layer finds the caller's line with `callStackGet()`, by looking for the nearest frame in `main.cfs`, so the student's code has to stay in that file for its lines to be reported.
BoxLang prints a syntax error as `main.cfs: Line: 4`, and `error_line` in `config.json` gives the engine that form.

The interop layer stops the program with BoxLang's `cliExit()`, after flushing what `writeOutput` has buffered.
A `catch` block can't catch that, and a `finally` block doesn't run.

## Features

The runner's `features-list` branch, https://github.com/iHiD/cfml-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.
