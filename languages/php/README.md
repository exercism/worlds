# PHP

PHP runs inside its test runner's image, `worlds/php-test-runner`.
The runner's `bin/run-program.sh` has none of the `programs` features.
It runs `php main.php` and nothing more.
Nothing is built, and a scenario takes about 0.03 seconds.

A world's functions are global functions with camelCase names, such as `turnLeft()`, and the student's file loads them with `require_once __DIR__ . '/maze.php';`.
A program that defines its own `move()` stops with "Cannot redeclare function move()".
The interop layer finds the caller's line with `debug_backtrace()`, by looking for the nearest frame in `main.php`, so the student's code has to stay in that file for its lines to be reported.

The image uses PHP's production settings, so an uncaught error goes to the error output as "PHP Fatal error: ..." with its line.
The interop layer stops the program with `exit`.
A `catch` block can't catch that, and a `finally` block doesn't run.
A function registered with `register_shutdown_function` and an object's `__destruct` still run after the stop.
