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
