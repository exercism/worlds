# Kotlin

Kotlin runs inside its test runner's image, `worlds/kotlin-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/kotlin-test-runner.
`bin/build-program.sh` compiles every `.kt` file in the folder once with the image's Kotlin compiler, and leaves the classes in the folder's `classes` folder.
`bin/run-program.sh` runs `main` from `Main.kt` for each scenario.
In the image, the build takes about 1.5 seconds and a scenario about 0.06 seconds.
The compiler's warnings come back at the start of each scenario's error output.

The world's functions and the student's code are top-level functions in the same package, so `Main.kt` calls `move()` with no import.
A program that defines its own `move()` will not compile, because the two functions conflict.

`Interop.exec` reads the caller's line from the stack trace.
It stops the program with `exitProcess`, after flushing its output.
The student's code can't catch that, and no `finally` block runs.

## Features

The runner's `features-list` branch, https://github.com/iHiD/kotlin-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

The runner's `stdout-per-line` branch, https://github.com/iHiD/kotlin-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.
`bin/run-program.sh` starts the JVM with an agent from the runner's `stdout-per-line/` folder, which replaces `System.out`.
Each print call sends one `@stdout_written` with all its text and the line of `Main.kt` that printed it, which the agent reads from the stack.
For an inlined function such as `println` or `repeat`, the agent reads the class's SMAP to find the line that called it.

The runner's `structured-errors` branch, https://github.com/iHiD/kotlin-test-runner/pull/4, also announces `programs.structured_errors`.
It sits on `features-list`, beside `executed-lines`.

- If the code doesn't compile, the build sends one `@error_raised` with the kind `compile` for each error the Kotlin compiler prints, with the line, and `file`, `start_column` and `raw`.
- If the program stops with an exception that nothing catches, the runner sends `@error_raised` with the kind `runtime` and the exception's class, such as `java.lang.ArrayIndexOutOfBoundsException`, then one `@error_frame_added` for each place in `Main.kt` in the stack trace.

The line and the frames cover `Main.kt` only.

The `executed-lines` branch, https://github.com/iHiD/kotlin-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.
The JVM has no hook that reports each line, so `bin/build-program.sh` rewrites the compiled classes from `Main.kt` with `line-trace.jar`, built in the image from the runner's `line-trace/` folder.
The runner sends `@line_started` before each line of `Main.kt` and one `@variable_changed` for each variable a line changed, with the line that changed it.

The trace works like this:

- A change made by the last line of a function is sent before the function returns.
- For `val total = walk(2)`, the change to `total` arrives after the function's lines and names the calling line.
- A function's parameters arrive as changes on its first line.

It has these limits:

- Only `Main.kt` is traced.
- A change to a property or a top-level `var` shows no change on that line.
- The lambda passed to an inline function such as `repeat` is traced, and the lines of the inline function itself are left out.
- The closing `}` of a lambda can run as a line of its own, and a `for` variable can show one more change, to the value that ended the loop.
- After 10,000 lines the runner sends `@lines_stopped` and stops tracing.
