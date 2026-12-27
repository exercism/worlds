# Clojure

Clojure runs inside its test runner's image, `worlds/clojure-test-runner`.
It runs the program with `bb --classpath .`, so the program runs in Babashka, as the track's tests do, with no build.
A scenario takes about 0.2 seconds on a Mac, where the image is emulated because Babashka's Alpine image is built for amd64 only.
A student who runs the program by hand needs the same `--classpath .`, so that `main.clj` can require `maze` and `interop`.

A function at run time has no dependable way to find the caller's line in Babashka.
So each of a world's functions is a macro in the world's namespace, and the macro passes the line of its own form to `interop/exec`.
A program can call `(move)`, and can't pass `move` as a value, so `(repeatedly 3 move)` is an error and `(repeatedly 3 #(move))` works.
A program that defines its own `move` after `(:require [maze :refer :all])` stops with the error "move already refers to #'maze/move".
Names use hyphens, so `turn_left` is `(turn-left)`.
A function that returns a boolean ends in `?` and loses a leading `is-`, so `is_alien_above` is `(alien-above?)`.

The interop layer stops the program with `System/exit`, which the student's code can't catch.
It makes one call at a time, so calls from a `future` or another thread work.

The playground's editor reads a `'` as the start of a string, so a quoted form such as `'[maze :refer :all]` is coloured as one up to the next `'` on its line.
It also colours a keyword inside a hyphenated name, such as the `when` in `when-not`.

## Features

The runner's `features-list` branch, https://github.com/iHiD/clojure-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/clojure-test-runner/pull/5, sits on `features-list` and also announces `programs.structured_errors`.

- If Babashka's reader fails, as on a bracket that isn't closed, the runner sends `@error_raised` with the kind `syntax` and the line where the unclosed form opens.
- If Babashka's analyser fails, as on `Unable to resolve symbol`, the kind is `compile`.
- If the program stops with any other error, the runner sends `@error_raised` with the kind `runtime` and the exception's class, then one `@error_frame_added` for each place in `main.clj` in the stack trace.

The runner reads Babashka's report from the end of the error output.
Babashka reads a program one form at a time, so the calls before an error still happen.
The line and the frames cover `main.clj` only.

The runner's `stdout-per-line` branch, https://github.com/iHiD/clojure-test-runner/pull/4, sits on `features-list` and adds `programs.stdout_per_line`.
Babashka can't read the running line from its call stack, so `bin/run-program.sh` runs `main.clj` through the runner's `stdout-per-line/printlines.clj`.
It passes each print function the line it is used on before it evaluates the program's forms.
Each call to `print`, `println`, `pr`, `prn`, `printf` or `newline` sends one `@stdout_written` with all its text and its line.

The `executed-lines` branch, https://github.com/iHiD/clojure-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.
Babashka has no hook that reports each line, so `bin/run-program.sh` runs `main.clj` through the runner's `line-trace/linetrace.clj`, which inserts the calls that report each line into the program's forms before it evaluates them.
The runner sends `@line_started` before each line of `main.clj` and one `@variable_changed` for each variable a line changed, with the line that changed it.

The trace works like this:

- A line starts at each form that runs as a step of its own: a top-level form, each form in a body, and each branch of an `if` or a `cond`.
- Each binding of a `let` starts its own line, and its local is sent as soon as it has its value.
  So for `(def total (walk 2))`, the change to `total` arrives after the lines of `walk`.
- A function's parameters arrive as changes on the line of its `defn`, and the locals of `loop`, `dotimes` and `doseq` on the form's line at each turn.

It has these limits:

- Only `main.clj` is traced.
- A change to an atom isn't sent.
- The steps of `->` and the body of `for` are not steps of their own.
- If `main.clj` can't be read, it runs untraced, so the error is the same as without the trace.
- After 10,000 lines the runner sends `@lines_stopped` and stops tracing.
