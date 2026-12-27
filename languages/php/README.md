# PHP

PHP runs inside its test runner's image, `worlds/php-test-runner`.
The runner's features are under "Features" below.
Nothing is built, and a scenario takes about 0.03 seconds.

A world's functions are global functions with camelCase names, such as `turnLeft()`, and the student's file loads them with `require_once __DIR__ . '/maze.php';`.
A program that defines its own `move()` stops with "Cannot redeclare function move()".
The interop layer finds the caller's line with `debug_backtrace()`, by looking for the nearest frame in `main.php`, so the student's code has to stay in that file for its lines to be reported.

The image uses PHP's production settings, so an uncaught error goes to the error output as "PHP Fatal error: ..." with its line.
The interop layer stops the program with `exit`.
A `catch` block can't catch that, and a `finally` block doesn't run.
A function registered with `register_shutdown_function` and an object's `__destruct` still run after the stop.

## Features

The runner's `features-list` branch, https://github.com/iHiD/php-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/php-test-runner/pull/3, announces `programs.stdout` and `programs.structured_errors`.

- If the code has a syntax error, the runner sends `@error_raised` with the kind `syntax`, the line, and `file` and `raw`.
- If the program stops with an error that nothing catches, the runner sends `@error_raised` with the kind `runtime`, then one `@error_frame_added` for each place in `main.php` that was running.
- The type is the class of what was thrown, or `Fatal error` for a fatal error that isn't an exception, such as a function declared twice, which counts as `syntax`.

The line and the frames cover `main.php` only.
The interop layer's stop with `exit` sends no error.

The runner's `executed-lines` branch, https://github.com/iHiD/php-test-runner/pull/4, sits on `features-list` and also announces `programs.executed_lines`.

- Before each line of `main.php` runs, the runner sends `@line_started`.
- Before the next line starts, it sends `@variable_changed` for each variable the last line changed, cut to 100 characters.
- A function's last line is sent as it returns, and the program's last line is sent when the program ends without an error.
- After 10,000 lines the runner sends `@lines_stopped`, and the program carries on without being traced.

PHP has no hook before each line, so the runner parses `main.php` with nikic/php-parser and adds a call before each statement and in each loop's condition, without moving a line.
It runs that copy from `main.php`'s own path, so `__DIR__`, `__FILE__` and the error messages are unchanged.
An uncaught exception's stack trace has one more frame, for the runner's `program/trace.php`.
A function's parameters are sent on its `function` line.
A 10,000-line trace takes about 0.05 seconds.

The runner's `stdout-per-line` branch, https://github.com/iHiD/php-test-runner/pull/5, sits on `features-list` and also announces `programs.stdout_per_line`.

- Each print reaches the engine as `@stdout_written`, with the line of `main.php` that printed it and the text, in order with the world's calls.
- A print inside a function names the line in the function, and a print from another file names the line in `main.php` that led there.
- The text goes to the pipe in place of the program's output.

An output buffer with a chunk size of 1, started by an `auto_prepend_file`, hands the runner each `echo`, `print` and `printf` as it happens, and `debug_backtrace` gives the line.
An `echo` with several arguments sends one event for each, and so does each piece that `var_dump` prints.
A write to `STDOUT`, and the output of a subprocess started with `proc_open`, still go to the program's output.
