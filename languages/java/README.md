# Java

Java runs inside its test runner's image, `worlds/java-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/java-test-runner.
`bin/build-program.sh` compiles `Main.java` once with `javac`, along with the other files the program uses, and leaves the classes in the folder's `classes` folder.
`bin/run-program.sh` runs `java -cp classes Main` for each scenario.
In the image, the build takes about 0.4 seconds and a scenario about 0.05 seconds.

A program starts with `import static exercism.Maze.*;`, with the world's name in place of `Maze`.
The world's library and the interop layer are in the `exercism` package, because Java has no static import from a class without a package.

`Interop.exec` reads the line of the student's code that made the call from the stack.
It stops the program with `System.exit`.

## Features

The runner's `features-list` branch, https://github.com/iHiD/java-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `stdout-per-line` branch, https://github.com/iHiD/java-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.
`bin/run-program.sh` starts the JVM with an agent from the runner's `stdout-per-line/` folder, which replaces `System.out`.
Each print call sends one `@stdout_written` with all its text and the line of `Main.java` that printed it, which the agent reads from the stack.

The runner's `structured-errors` branch, https://github.com/iHiD/java-test-runner/pull/4, also announces `programs.structured_errors`.
It sits on `features-list`, beside `executed-lines`.

- If the code doesn't compile, the build sends one `@error_raised` with the kind `compile` for each error javac prints, with the line, and `file`, `start_column` and `raw`.
- If the program stops with an exception that nothing catches, the runner sends `@error_raised` with the kind `runtime` and the exception's class, such as `java.lang.ArrayIndexOutOfBoundsException`, then one `@error_frame_added` for each place in `Main.java` in the stack trace.

The line and the frames cover `Main.java` only.

The `executed-lines` branch, https://github.com/iHiD/java-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.
The JVM has no hook that reports each line, so `bin/build-program.sh` rewrites the compiled classes from `Main.java` with `line-trace.jar`, built in the image from the runner's `line-trace/` folder.
The runner sends `@line_started` before each line of `Main.java` and one `@variable_changed` for each variable a line changed, with the line that changed it.

The trace works like this:

- A change made by the last line of a method is sent before the method returns.
- For `int total = walk(2);`, the change to `total` arrives after the method's lines and names the calling line.
- A method's parameters arrive as changes on its first line.

It has these limits:

- Only `Main.java` is traced.
- A method that changes a field shows no change on that line.
  The change shows on the caller's line if the caller holds the object in a variable.
- Several statements on one line make one `@line_started`.
- An object of the student's own class with no `toString` shows its fields, as `Robot { position = 3 }`.
- After 10,000 lines the runner sends `@lines_stopped` and stops tracing.
