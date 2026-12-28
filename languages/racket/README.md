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

The runner's `executed-lines` branch, https://github.com/iHiD/racket-test-runner/pull/3, sits on `features-list` and also announces `programs.executed_lines`.

- Before each step of `main.rkt` runs, the runner sends `@line_started`: a form at the top of the module, each form in a body, each branch of an `if`, each clause of a `cond` and each binding of a `let`.
- When `define`, `set!` or `let` gives a variable a value, it sends `@variable_changed` with the value as `print` shows it, cut to 100 characters.
- Each call of a function starts its line again and sends its parameters, so each turn of a `for` or a named `let` sends its variables.
- After 10,000 lines the runner sends `@lines_stopped`, and the program carries on without being traced.

Racket has no hook that is called on each line of compiled code, so the build compiles `main.rkt` as `raco make` does and rewrites the fully expanded module with the passes in `bin/pass-*.rkt`.
Procedures, and names that a macro made, are left out.

The runner's `structured-errors` branch, https://github.com/iHiD/racket-test-runner/pull/4, sits on `features-list` and also announces `programs.structured_errors`.

- If `main.rkt` doesn't compile, the build sends `@error_raised` with the kind `syntax`, the line, Racket's name for the error as the type, such as `exn:fail:syntax:unbound`, and `file`, `start_column` and `raw`.
- If the program stops with an error that nothing catches, the runner sends `@error_raised` with the kind `runtime`, such as `exn:fail:contract:divide-by-zero`, then one `@error_frame_added` for each function in `main.rkt` that was running, with its name.

Racket's own list of the places that are running names functions more often than lines, so the build marks each step with its line.
A call that is the last thing a function does takes that function's place, so the frames leave it out.

The runner's `stdout-per-line` branch, https://github.com/iHiD/racket-test-runner/pull/5, sits on `features-list` and also announces `programs.stdout_per_line`.

- Each print reaches the engine as `@stdout_written`, with the line of `main.rkt` that printed it and the text, in order with the world's calls.
- A print is a call to `display`, `displayln`, `printf` or one of Racket's other printing functions, and the value that `#lang racket` prints for an expression at the top of the module is one too.
- The text goes to the pipe in place of the program's output.

The image's Dockerfile fetches Racket's installer from a mirror whose certificate Docker didn't trust here, so these branches were checked in an image built from the same installer, downloaded on the Mac.
