# Racket

Racket runs inside its test runner's image, `worlds/racket-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/racket-test-runner.
`bin/build-program.sh` compiles `main.rkt` and the modules it requires once with `raco make`, in about 0.4 seconds, and leaves the compiled files in the folder's `compiled` folder.
`bin/run-program.sh` runs `racket main.rkt` for each scenario, which loads the compiled files, in about 0.2 seconds.
Nearly all of that is Racket loading the `racket` language, and a program that starts with `#lang racket/base` takes about 0.1 seconds.

The runner's Dockerfile installs Racket for x86-64 only, and that installer fails under emulation on an ARM Mac.
On an ARM Mac, build the image from a copy of the Dockerfile that installs `racket-9.3-aarch64-linux-buster-cs.sh` in place of the x86-64 installer.

A program starts with `#lang racket` and `(require "maze.rkt")`, with the world's name in place of `maze`.
Names use hyphens, so `turn_left` is `(turn-left)`.
A function that returns a boolean ends in `?` and loses a leading `is-`, so `is_alien_above` is `(alien-above?)`.

Each of a world's functions is a macro, and the macro passes the line of its own form to `exec-interop`.
A program can also pass a function as a value, as in `(for-each (lambda (step) (step)) (list move turn-left))`.
Each call then reports the line where the name was written.
A call with the wrong number of arguments, such as `(move 3)`, is a compile error on its line.
If a program defines its own `move`, Racket uses the program's definition and gives no error.

Requiring the world's module opens the pipes and sends `program_started`, before the first line of the student's code.
The interop layer makes one call at a time, so calls from another thread work.

`exec-interop` stops the program with the exit handler it read before the student's code started.
Nothing in the student's code can catch that: no `with-handlers` clause, no `dynamic-wind` and no `exit-handler` of the student's own.

A compile error has the form `main.rkt:5:0:`, and the engine marks its line.
The error is followed by about fifteen lines of the compiler's own call stack.
Racket prints no line for an error at run time, such as `(car 5)`, so the engine marks none.

## Features

The runner's `features-list` branch, https://github.com/iHiD/racket-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.
