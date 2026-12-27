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
