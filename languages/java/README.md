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
