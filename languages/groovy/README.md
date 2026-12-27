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
