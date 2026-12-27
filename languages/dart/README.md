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
