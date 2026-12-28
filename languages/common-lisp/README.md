# Common Lisp

Common Lisp runs inside its test runner's image, `worlds/common-lisp-test-runner`, which has SBCL.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/common-lisp-test-runner.
`bin/build-program.sh` compiles each `.lisp` file in the folder once with `compile-file`, in about 0.06 seconds, and leaves a `.fasl` file next to it.
`bin/run-program.sh` loads those `.fasl` files for each scenario, in about 0.03 seconds.
The compiler's warnings come back at the start of each scenario's error output, each as `main.lisp:7:` and the message.

A program is `main.lisp`.
It starts with a `defpackage` that uses the world's package, such as `(:use :cl :maze)`, and an `in-package`.
Names use hyphens, so `turn_left` is `(turn-left)`.
A function that returns a boolean ends in `-p` and loses a leading `is-`, so `is_alien_above` is `(alien-above-p)`.

The runner compiles and loads the other files in the folder before `main.lisp`, in name order.
So `interop.lisp` comes before the world's file, which uses it.
A world with a name that sorts before `interop` would need the interop file renamed.
A student who runs the program by hand loads the three files in that order, with `sbcl --load interop.lisp --load maze.lisp --load main.lisp`.

A function in Common Lisp can't see the line of the code that called it.
So `interop.lisp` changes the reader to note the line that each list starts on.
Each of a world's functions has a compiler macro, and while `main.lisp` compiles, the macro turns `(move)` into a call that carries its line.
The functions are still ordinary functions, so `#'move` can be passed as a value.
A call the compiler can't see, such as `(funcall step)` or `(mapc #'funcall (list #'move))`, reports line 0.
`(funcall #'move)` reports its own line.

The world's package is locked.
If a program defines its own `move`, the build stops with the error "Lock on package MAZE violated when defining MOVE as a function", on that line.

Loading `interop.lisp` runs no code, because the build loads it too.
So the interop layer opens the pipes and sends `program_started` on the first call.
A runner that sends its own events calls `interop:connect` before the program starts, so the events come after `program_started`, and writes each event with `interop:send`.
Each call flushes the program's output and the events first, so they stay in order with the calls.
It makes one call at a time, so calls from another thread work.

`interop:exec` stops the program with `(sb-ext:exit :abort t)`, after flushing its output.
Nothing in the student's code can catch that, and no `unwind-protect` cleanup form runs.

A file that doesn't compile stops the build, and the engine marks the line.
That covers a missing bracket, a malformed form and a variable that is never defined.
A call to a function that is never defined is a warning in Common Lisp, so the build passes, and the program stops with an error when it reaches the call.
The engine still marks the line, because the warning names it.
Any other error at run time is reported as its type and message with no line, such as `DIVISION-BY-ZERO: arithmetic error DIVISION-BY-ZERO signalled`.

A program can use what comes with SBCL, and the libraries the test runner has loaded (`uiop`, `alexandria`, `fiveam` and `st-json`).
It can't use Quicklisp to fetch others, because the container has no network.

The playground's editor reads a `'` as the start of a string, so a quoted form such as `'(1 2 3)` is coloured as one up to the next `'` on its line.
It splits a name at each hyphen, so it colours the `if` in `remove-if` and leaves `in-package` plain.

## Features

The runner's `features-list` branch, https://github.com/iHiD/common-lisp-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

The three feature branches below share one tracer, `program/trace.lisp` in the runner.
The build compiles `main.lisp` a second time with it, and the run loads that copy.
Its reader notes the line of each list, and SBCL's code walker puts a call in front of each form read from the file, after every macro has been expanded.
If the traced copy fails to compile, the program runs untraced, and `@launched` leaves out `programs.executed_lines` and `programs.stdout_per_line`.

The runner's `executed-lines` branch, https://github.com/iHiD/common-lisp-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- The program sends `@line_started` before each line, and again each time a form on the line runs again, so each pass of a loop shows, even of a loop written on one line.
- It sends `@variable_changed` for each variable named in `main.lisp` that a line sets, binds or changes through a place, such as `table` after `(setf (gethash :k table) 1)`.
  Values are written by `prin1` in lower case, so a string is in quotes.
  A function's parameters are sent with its `defun` line.
- A change made inside a function that the program calls, such as `(nreverse items)`, sends no event.
  The step of a `dotimes` or `loop` is reported on the body's last line.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/common-lisp-test-runner/pull/4, sits on `executed-lines` and adds `programs.structured_errors`.

- A reader error found by the build, such as a missing bracket, is sent with the kind `syntax`, its line, `file`, `start_column` and `raw`.
- Any other error or full warning from the compiler, such as a malformed `let` or an undefined variable, is a `compile` error.
  A style warning, such as a call to a function that is never defined, lets the build pass and isn't sent.
- An error while the program runs is a `runtime` error with the condition's type, such as `DIVISION-BY-ZERO`, and the line it happened on.
  It has one `@error_frame_added` for each call in `main.lisp`, the innermost first, and the top level last with no function name.

The runner's `stdout-per-line` branch, https://github.com/iHiD/common-lisp-test-runner/pull/5, sits on `executed-lines` and adds `programs.stdout_per_line`.

- The run replaces `*standard-output*` with a stream that sends what the program prints as `@stdout_written`, with the line that printed it, before each new line, variable change and call, and when the program ends.
- A function brings back its caller's line when it returns, so `(format t "~A" (greet))` sends what `greet` prints with `greet`'s lines, and the rest with the caller's line.
