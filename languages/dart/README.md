# Dart

Dart runs inside its test runner's image, `worlds/dart-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/dart-test-runner.
`bin/build-program.sh` compiles `main.dart` once, in about 0.3 seconds, and leaves the program in the folder as `program.dill`.
`bin/run-program.sh` runs that file with the Dart VM for each scenario, in about 0.05 seconds.
A program can use Dart's own libraries (`dart:io`, `dart:math` and the rest) and no packages, because the folder has no `pubspec.yaml`.

A program starts with `import 'maze.dart';`, with the world's name in place of `maze`.
A world's functions are top-level functions in camel case, such as `turnLeft()` and `canMove()`.
If a program defines its own `move()`, Dart uses the program's function in that file and gives no error.

The interop layer finds the caller's line in `StackTrace.current`, by looking for the nearest frame in `main.dart`, so the student's code has to stay in that file for its lines to be reported.

Dart runs no code before `main`, so the interop layer opens the pipes and sends `program_started` on the first call.

`Interop.exec` stops the program with `exit`.
The student's code can't catch that, and no `finally` block runs.

## Features

The runner's `features-list` branch, https://github.com/iHiD/dart-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/dart-test-runner/pull/3, sits on `features-list` and also announces `programs.executed_lines`.

- Before each statement of `main.dart` runs, the runner sends `@line_started`.
- When a statement declares a local variable with a value, assigns to one, or uses `++` or `--` on one, it sends `@variable_changed` with the value as `toString` gives it, with a string in quotes, cut to 100 characters.
- Each time a function, a method or a loop's body starts, its line starts again and its parameters and the loop's variables are sent.
- After 10,000 lines the runner sends `@lines_stopped`, and the program carries on without being traced.

The Dart VM has no hook that is called on each line, so the build parses `main.dart` with the `analyzer` package and compiles a copy in `.trace` with calls put in on the statements' own lines.
That adds about 5 seconds to the build.

The runner's `structured-errors` branch, https://github.com/iHiD/dart-test-runner/pull/4, sits on `features-list` and also announces `programs.structured_errors`.

- If `main.dart` doesn't compile, the build sends `@error_raised` for each error, with the kind `compile`, the line, and `file`, `start_column` and `raw`.
- If the program stops with an exception that nothing catches, the runner sends `@error_raised` with the kind `runtime`, then one `@error_frame_added` for each frame in `main.dart`, with the function's name.

The runner reads both from what Dart prints, which gives no class, so the type is the class name that the text starts with, such as `RangeError`, or empty.
The run-time error is sent once the program has ended.

The runner's `stdout-per-line` branch, https://github.com/iHiD/dart-test-runner/pull/5, sits on `features-list` and also announces `programs.stdout_per_line`.

- Each `print`, and each write to `stdout`, reaches the engine as `@stdout_written`, with the line of `main.dart` that printed it and the text, in order with the world's calls.
- A print inside a function names the line in the function, and a print from another file names the line in `main.dart` that led there.
- The text goes to the pipe in place of the program's output.

The build compiles an entry file that runs `main` in a zone that catches `print`, with its own `stdout` put in place through `IOOverrides`.
