# Ballerina

Ballerina runs inside its test runner's image, `worlds/ballerina-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/ballerina-test-runner.
`bin/build-program.sh` builds the folder once with `bal build --offline`, in about 1.2 seconds, and leaves the program in the folder as `target/bin/solution.jar`.
`bin/run-program.sh` runs that jar with `java -jar` for each scenario, in about 0.3 seconds, most of which is the JVM starting.

A program's folder is a Ballerina package, so the engine also writes a `Ballerina.toml` into it.
The student's code is `main.bal`, and its `main` function has to be `public`.
The world's library and the interop layer are other files of the same module, so a program imports nothing to use them.
A world's functions are in camel case, such as `turnLeft()` and `canMove()`.
If a program defines its own `move()`, the build stops with a "redeclared symbol" error.
That error names the library's file, so the engine marks no line for it.
The build has no network, so a program can import the modules that come with Ballerina, such as `ballerina/io`, and nothing from Ballerina Central.

Ballerina's own library has no call that ends a program, so the interop layer uses Ballerina's Java interop: it opens the pipes with `java.io` classes and stops the program with `System.exit`.
The student's code can't catch that, with `trap` or anything else.
Module-level variables and `init` run before `main`, so `program_started` is sent before the student's code starts.

`execInterop` finds the caller's line in the stack trace of a new `error`, by looking for the nearest frame in `main.bal`.
The student's code has to stay in that file for its lines to be reported.

A compile error is in the compiler's form, `ERROR [main.bal:(3:17,3:22)] ...`, and the engine marks its line.
The compiler's warnings, such as an unused variable, are in each scenario's error output.

## Features

The runner's `features-list` branch, https://github.com/iHiD/ballerina-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/ballerina-test-runner/pull/3, announces `programs.executed_lines`.

- Ballerina compiles `main.bal` to JVM classes, so the runner starts the program with the Java runner's line tracer as a Java agent, which rewrites the classes as they load.
- The program sends `@line_started` before each line of `main.bal`, and `@variable_changed` for each local variable a line changed, including a list changed by `push`.
  The line that declares `main` and each closing `}` are left out.
- A function's parameters are sent on its first line.
  When `int walked = walk(2);` is on line 13, the change arrives after `walk`'s lines and names line 13.
- Values are text in Ballerina's own form: `"maze"`, `[1,2]`, `{"a":1}`, `1.25d`, and an object as `Counter {count: 1}`.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/ballerina-test-runner/pull/4, announces `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` for each error, with the line, `file`, `start_column`, `end_line`, `end_column` and `raw`.
  A syntax error has the kind `syntax`, and only the first one is sent.
- An error in the world's library, such as `redeclared symbol 'move'`, keeps its file and has no line.
- If an error stops the program, the runner sends `@error_raised` with the kind `runtime`, the language error's name as the type (such as `IndexOutOfRange`), and the message from its detail.
  Then it sends one `@error_frame_added` for each place in `main.bal` on the stack.
- An error returned from `main` has no line, because Ballerina prints only its message.

The runner's `stdout-per-line` branch, https://github.com/iHiD/ballerina-test-runner/pull/5, announces `programs.stdout_per_line`.

- The runner also starts the program with the Java runner's print agent, which replaces `System.out`.
- Each `io:println` and `io:print` is sent as `@stdout_written` with the line of the innermost frame in `main.bal`, and the text still goes to the output.

Only `main.bal` is traced.
