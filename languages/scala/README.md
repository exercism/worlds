# Scala

Scala runs inside its test runner's image, `worlds/scala-test-runner`.
It compiles every `.scala` file in the folder with Scala 3, then runs the `@main def main()` from `Main.scala` in a new JVM.
The compile starts from the warm JVM saved in the image for test runs, so a scenario takes about 0.8 seconds.
A cold `scalac` takes about 5 seconds for the same program.

The world's functions and the student's code are top-level functions in the same package, so `Main.scala` calls `move()` with no import.
A program that defines its own `move()` will not compile, and the compiler reports the error against the world's library file (`Maze.scala`), not the student's line.
The entry point must be named `main`, because the script runs the class called `main`.

`Interop.exec` reads the caller's line from the stack trace.
It stops the program with `sys.exit`, after flushing its output.
The student's code can't catch that, and no `finally` block runs.
It makes one call at a time, so calls from another thread work.

The test runner's Dockerfile builds only for x86-64, because it saves the warm JVM with CPU features that the JVM offers only there.
On an Apple Silicon Mac, build the image with `-XX:CPUFeatures=generic` taken out of `bin/checkpoint.sh`.
The Dockerfile also uses `ADD --unpack`, which needs a newer Docker than 20.10.

## Features

The runner's `features-list` branch, https://github.com/iHiD/scala-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/scala-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.
`bin/run-program.sh` starts the program with `line-trace.jar` as a Java agent, which rewrites the classes from `Main.scala` as they load.
The jar is built in the image from the runner's `line-trace/` folder, the rewriter shared with Java, Kotlin and Groovy.
The runner sends `@line_started` before each line of `Main.scala` and one `@variable_changed` for each variable a line changed, with the line that changed it.

The trace works like this:

- A change made by the last line of a method is sent before the method returns.
- For `val total = walk(2)`, the change to `total` arrives after the method's lines and names the calling line.
- A method's parameters arrive as changes on its first line.
- A `for` loop's variable arrives on the body's first line each time the loop goes round.
  A `var` that the body changes arrives on the line that changed it, and again on the `for` line once the loop ends.
- The line of `@main def main()` arrives once, before the program's first line.

It has these limits:

- Only `Main.scala` is traced.
- A method that changes a field shows no change on that line, and the `val`s and `var`s of an `object` never show.
- Several statements on one line make one `@line_started`.
- After 10,000 lines the runner sends `@lines_stopped` and stops tracing.

The runner's `stdout-per-line` branch, https://github.com/iHiD/scala-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.
`bin/run-program.sh` starts the JVM with an agent from the runner's `stdout-per-line/` folder, the Java runner's, which replaces `System.out`.
Each print call sends one `@stdout_written` with all its text and the line of `Main.scala` that printed it, which the agent reads from the stack.
`println`, `print`, `printf` and `Console.out` all go through it.

The runner's `structured-errors` branch, https://github.com/iHiD/scala-test-runner/pull/4, sits on `features-list` and adds `programs.structured_errors`.

- If the code doesn't compile, the runner sends one `@error_raised` for each error, with the kind `syntax` or `compile`, the compiler's error code as the type (such as `E007`), the line, and `file`, `start_column`, `end_line`, `end_column` and `raw`.
  The runner's own jar runs the compiler with a reporter that writes these events, so they come from the compiler's data, with no parsing of its text.
- If the program stops with an exception that nothing catches, the runner sends `@error_raised` with the kind `runtime` and the exception's class, then one `@error_frame_added` for each place in `Main.scala` in the stack trace.
  Each frame has its name in the Scala source, such as `first` for a top-level function, `Counter.first` for a method of an object, and `count` for a lambda inside `count`.

The line and the frames cover `Main.scala` only.
