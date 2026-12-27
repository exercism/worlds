# Groovy

Groovy runs inside its test runner's image, `worlds/groovy-test-runner`, which has Groovy 4 on Java 21.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/groovy-test-runner.
`bin/build-program.sh` compiles every `.groovy` file in the folder once, and leaves the classes in the folder's `classes` folder.
`bin/run-program.sh` runs the `Main` class for each scenario.
In the image, the build takes about 0.7 seconds and a scenario about 0.25 seconds, most of it the JVM loading Groovy.
The image has no `groovy` or `groovyc` command, so both scripts run `java` with the Groovy jar that Maven saved in the image.

## What the student writes

A program is a Groovy script, `Main.groovy`, and it starts with `import static Maze.*`, with the world's name in place of `Maze`.
Each of a world's functions is a static method of that class with a camelCase name, such as `turnLeft()`.
A program can pass one as a value, as in `def step = Maze.&move`.
The call then reports the line that calls the value.

A program that defines its own `move()` gets no error.
Groovy calls the script's own method, and the world's `move` is never called.

## The interop layer

`Interop.exec` reads the line of the student's code from the stack.
Groovy puts frames of its own between a caller and the method it calls, so `Interop.exec` takes the nearest frame in `Main.groovy`.
The student's code has to stay in that file for its lines to be reported.
A call from a closure reports the line inside the closure.

`Interop.exec` stops the program with `Runtime.halt`, after flushing its output.
The student's code can't catch that, and no `finally` block or shutdown hook runs.
It makes one call at a time, so calls from another thread work.

## Errors

A compile error has the form `Main.groovy: 4: unable to resolve class Strng`, and `error_line` in `config.json` gives the engine that form.
For some syntax errors, such as a missing `)`, Groovy reports the line where the statement ends, so the mark can be a few lines below the mistake.
A script is compiled without type checks.
A misspelt function name or a wrong type compiles, and stops the program with an exception when its line runs.
The exception's stack trace has `Main.groovy:4` in it, and the engine marks that line.

## Features

The runner's `features-list` branch, https://github.com/iHiD/groovy-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/groovy-test-runner/pull/5, also announces `programs.structured_errors`.
It sits on `features-list`, beside `executed-lines`.

- If the code doesn't compile, the build sends one `@error_raised` with the kind `compile` for each error the Groovy compiler prints, with the line, and `file`, `start_column` and `raw`.
  A syntax error is one of these.
- If the program stops with an exception that nothing catches, the runner sends `@error_raised` with the kind `runtime` and the exception's class, such as `groovy.lang.MissingMethodException`, then one `@error_frame_added` for each place in `Main.groovy` in the stack trace.

The line and the frames cover `Main.groovy` only.
The script's top-level code runs in `Main.run`, so its frames have an empty method.

The runner's `stdout-per-line` branch, https://github.com/iHiD/groovy-test-runner/pull/4, sits on `features-list` and adds `programs.stdout_per_line`.
`bin/run-program.sh` starts the JVM with an agent from the runner's `stdout-per-line/` folder, which replaces `System.out`.
Each print call sends one `@stdout_written` with all its text and the line of `Main.groovy` that printed it, which the agent reads from the stack.

The `executed-lines` branch, https://github.com/iHiD/groovy-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.
The JVM has no hook that reports each line, so `bin/build-program.sh` rewrites the compiled classes from `Main.groovy` with `line-trace.jar`, built in the image from the runner's `line-trace/` folder.
The runner sends `@line_started` before each line of `Main.groovy` and one `@variable_changed` for each variable a line changed, with the line that changed it.

The trace works like this:

- A change made by the last line of a method is sent before the method returns.
- For `def total = walk(2)`, the change to `total` arrives after the method's lines and names the calling line.
- A method's parameters arrive as changes on its first line.

It has these limits:

- Only `Main.groovy` is traced.
- A script variable with no `def` or type lives in the script's binding and never shows.
- A closure's change to a variable it shares with the script shows on the line that called the closure.
- A map shows in Java's form, `{a=1}`.
- After 10,000 lines the runner sends `@lines_stopped` and stops tracing.
