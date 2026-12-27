# Scheme

Scheme runs inside its test runner's image, `worlds/scheme-test-runner`, which has GNU Guile 3.0.
Guile is the only Scheme the track's runner supports.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/scheme-test-runner.
`bin/build-program.sh` compiles each `.scm` file in the folder once with `guild compile`, in about 0.55 seconds, and leaves a `.go` file next to it.
`bin/run-program.sh` loads `main.go` with `guile` for each scenario, in about 0.015 seconds.
The compiler's warnings come back at the start of each scenario's error output, each as `main.scm:3:13: warning:` and the message.

A program is `main.scm`, and it starts with `(import (maze))`, with the world's name in place of `maze`.
Names use hyphens, so `turn_left` is `(turn-left)`.
A function that returns a boolean ends in `?` and loses a leading `is-`, so `is_alien_above` is `(alien-above?)`.

The world's library and `interop.scm` are Guile modules, `(maze)` and `(interop)`.
Each of a world's functions is a macro, and the macro passes the line of its own form to `exec-interop`.
A program can also pass a function as a value, as in `(for-each (lambda (step) (step)) (list move turn-left))`.
Each call then reports the line where the name was written.
A call with the wrong number of arguments, such as `(move 3)`, is a compile error on its line.
If a program defines its own `move`, Guile uses the program's definition and gives no error.

The build loads `interop.scm` when it compiles the files that import it.
So the interop layer opens the pipes and sends `program_started` on the first call.
It makes one call at a time, so calls from another thread work.

`exec-interop` stops the program with `primitive-_exit`, after flushing every port.
Nothing in the student's code can catch that: no `catch`, no `with-exception-handler` and no `dynamic-wind`.

A file that doesn't compile stops the build, and the engine marks the line, as in `main.scm:5:1: unexpected end of input while searching for: )`.
Guile gives a few malformed forms no position, such as `(if)`, which it reports at `unknown location`.
A name that is never defined is a warning, so the build passes, and the program stops with an error when it reaches the name.
An error at run time prints a backtrace and then a line such as `main.scm:6:0: boom`.
`error_line` in `config.json` reads the line from the last frame of `main.scm` in the backtrace, so that a warning printed by the build doesn't take its place.
Scheme keeps no frame for a call in tail position.
So an error inside one of Guile's own procedures has no line if every call that led to it was a tail call, as in a `main.scm` that ends with `(for-each car '(1 2))`.

The image sets `GUILE_AUTO_COMPILE=0`.
A student who runs the program by hand with `guile -L . main.scm` gets Guile's interpreter, which reports line 0 for a function passed as a value and no line for an error at run time.

The playground's editor reads a `'` as the start of a string, so a quoted form such as `'(1 2 3)` is coloured as one up to the next `'` on its line.
It splits a name at each hyphen, so it colours the `if` in `remove-if`.

## Features

The runner's `features-list` branch, https://github.com/iHiD/scheme-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
