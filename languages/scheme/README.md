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

The runner's `executed-lines` branch, https://github.com/iHiD/scheme-test-runner/pull/3, sits on `features-list` and also announces `programs.executed_lines`.

- Before each step of `main.scm` runs, the runner sends `@line_started`: a top-level form, each form in a body, each branch of an `if`, each clause of a `cond` and each binding of a `let`.
- When `define`, `set!` or `let` gives a variable a value, it sends `@variable_changed` with the value as `write` shows it, cut to 100 characters.
- Each call of a function starts its line again and sends its parameters, so each turn of a `do` or a named `let` sends its variables.
- After 10,000 lines the runner sends `@lines_stopped`, and the program carries on without being traced.

Guile has no hook that is called on each line of compiled code, so the build expands each top-level form as `guild compile` does and rewrites the expanded code (Tree-IL) with the passes in `bin/pass-*.scm`.
Procedures, and names that a macro made, are left out.

The runner's `structured-errors` branch, https://github.com/iHiD/scheme-test-runner/pull/4, sits on `features-list` and also announces `programs.structured_errors`.

- If `main.scm` doesn't compile, the build sends `@error_raised` with the kind `syntax`, the line, the type (`read-error` or `syntax-error`), and `file`, `start_column` and `raw`.
- If the program stops with an error that nothing catches, the runner sends `@error_raised` with the kind `runtime` and the error's key as the type, such as `wrong-type-arg`, then one `@error_frame_added` for each place in `main.scm` that was running.

Guile inlines small procedures, so the frames, like Guile's own backtrace, often have fewer places than the code has calls.

The runner's `stdout-per-line` branch, https://github.com/iHiD/scheme-test-runner/pull/5, sits on `features-list` and also announces `programs.stdout_per_line`.

- Each print reaches the engine as `@stdout_written`, with the line of `main.scm` that printed it and the text, in order with the world's calls.
- A print is a call to `display`, `write`, `newline`, `format` or one of Guile's other printing procedures, and each call is one event.
- The text goes to the pipe in place of the program's output.

The build rewrites each print into a call that carries its line, because a tail call takes a function's frame off Guile's stack.
