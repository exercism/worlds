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
