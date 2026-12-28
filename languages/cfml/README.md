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

`bin/run-program.sh` runs `bin/run-program.bxs`, which registers an interceptor for BoxLang's `onParse` event and then includes `main.cfs`.
BoxLang announces `onParse` after it parses a file and before it compiles it, so the interceptor can change the parsed tree of `main.cfs`.
Each inserted node takes the position of the statement beside it, so no line moves in errors or in the lines of the world's calls.
`@launched` lists one feature for each file in the runner's `bin/worlds/`.

The runner's `executed-lines` branch, https://github.com/iHiD/cfml-test-runner/pull/3, announces `programs.executed_lines`.

- The program sends `@line_started` before each statement of `main.cfs`, and `@variable_changed` after each assignment and `x++`.
  A method call such as `names.append( "b" )`, or a function call that passes a variable, sends the variable if its value changed.
- A function's parameters are sent on the line of its declaration.
  A `while`, `do` or `for` line is sent each time its condition is checked, and a `for ( x in list )` line each time the loop goes round.
- The `include` of the world's library isn't traced, because it runs before the program has connected.
- Values are text: strings in quotes, arrays as `[1, 2]`, structs as `{A: 1}`, functions as `function`.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `stdout-per-line` branch, https://github.com/iHiD/cfml-test-runner/pull/4, announces `programs.stdout_per_line`.

- Each call to `println`, `print`, `writeOutput`, `echo`, `systemOutput`, `writeDump` or `dump` in `main.cfs` runs with the request's output pointed at a buffer, and sends what it printed as `@stdout_written` with the call's line.
- `writeOutput` text is sent straight away, so it keeps its order with the world's calls.

The runner's `structured-errors` branch, https://github.com/iHiD/cfml-test-runner/pull/5, announces `programs.structured_errors`.

- A syntax error comes from BoxLang's parser as kind `syntax`, type `ParseException`, with its line and column.
- A runtime error takes its line from the first frame in `main.cfs`, and its type from `throw()` or BoxLang's exception class, such as `KeyNotFoundException`.
  Each frame in `main.cfs` follows as `@error_frame_added`.
- The runner then writes the error to stderr and exits with code 1, so BoxLang's log of the error, with its Java stack, stays out of stdout.

The runner's base image, `cli-alpine-1.19.0`, is amd64 only.
The three branches were checked in an arm64 image built from `ortussolutions/boxlang:cli-1.19.0`, the same BoxLang on Debian.
