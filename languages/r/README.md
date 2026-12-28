# R

R runs inside its test runner's image, `worlds/r-test-runner`.
It runs `Rscript -e 'source("main.R", keep.source = TRUE, print.eval = TRUE)'` and nothing more.
The image has R 4.6.
Nothing is built, and a scenario takes about 0.3 seconds, most of it R starting up.

A world's functions are ordinary functions with the world's own names, such as `turn_left()`, and the student's file loads them with `source("maze.R")`.
A program that assigns its own `move` replaces the world's function without an error.
The interop function is `exec_interop`, because a sourced file has no module prefix.

The script runs the program with `source()` so that R keeps the file's source references.
`Rscript main.R` keeps none, and the interop layer would have no line to report.
`print.eval = TRUE` prints the value of a top-level expression, as `Rscript main.R` does.

R records a source reference for each statement, and a statement can cover many lines.
In an `if` with an `else if`, the second condition belongs to the statement that starts at the first `if`.
So the interop layer reads the file's parse data: if the statement names the called function once, it reports that line.
If the statement names the function twice, it reports the statement's first line.
The student's code has to stay in `main.R` for its lines to be reported.

The interop layer stops the program with `quit(runLast = FALSE)`.
`tryCatch` can't catch it, and an `on.exit` or `finally` handler doesn't run after the stop.
A finalizer registered with `reg.finalizer(onexit = TRUE)` still runs.

## Features

The runner's `features-list` branch, https://github.com/iHiD/r-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

## Features

The runner's `structured-errors` branch, https://github.com/iHiD/r-test-runner/pull/3, announces `programs.stdout` and `programs.structured_errors`.

- If the code has a syntax error, the runner sends `@error_raised` with the kind `syntax`, the line, and `file`, `start_column` and `raw`.
- If the program stops with an error that nothing catches, the runner sends `@error_raised` with the kind `runtime`, then one `@error_frame_added` for each place in `main.R` that was running.
- The type is the condition's first class, which is `simpleError` for R's own errors and for `stop()`.

The line and the frames cover `main.R` only.
The interop layer's stop with `quit()` sends no error.

The runner's `executed-lines` branch, https://github.com/iHiD/r-test-runner/pull/4, announces `programs.stdout` and `programs.executed_lines`.

- `bin/trace-lines.R` parses `main.R`, adds a call to the tracer before each statement with the statement's source reference, and runs the result with `source()`.
- The program sends `@line_started` before each line of `main.R`, and `@variable_changed` for each variable that a line changed.
- A `for` line is sent each time the loop goes round, with the new value of its variable, and an `else if` is sent on its own line.
- A parameter is sent on the function's first line only if its argument is a constant or simple arithmetic, because reading any other argument early could call the world out of order.
- Values are written as `deparse()` writes them, such as `"text"` or `c(1, 4)`.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `stdout-per-line` branch, https://github.com/iHiD/r-test-runner/pull/5, sits on `executed-lines` and announces `programs.stdout`, `programs.stdout_per_line` and `programs.executed_lines`.

- `bin/trace-lines.R` sinks the program's output into a raw connection, and each call it adds before a statement sends what has built up as `@stdout_written`, with the line that printed it.
- A print inside a function gets the function's line, and `print(f())` gets its own line.
- The interop layer calls `getOption("worlds.before_call")` before each call, and the runner sets it, so text printed earlier in the same statement arrives before the call.
- The runner also sends the output before an error stops R, at the end of the run, and from a finalizer when `quit()` stops the program.
- Output that bypasses R's connections, such as a subprocess's, still reaches stdout, and the engine shows it at the end.
