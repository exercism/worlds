# Kotlin

Kotlin runs inside its test runner's image, `worlds/kotlin-test-runner`.
The runner's `bin/run-program.sh` has none of the `programs` features.
It compiles every `.kt` file in the folder with the image's Kotlin compiler, then runs `main` from `Main.kt`, in about 1.6 seconds for each scenario.
The compile is about 1.5 seconds of that, and the compiler's warnings come back at the start of the program's error output.

The world's functions and the student's code are top-level functions in the same package, so `Main.kt` calls `move()` with no import.
A program that defines its own `move()` will not compile, because the two functions conflict.

`Interop.exec` reads the caller's line from the stack trace.
It stops the program with `exitProcess`, after flushing its output.
The student's code can't catch that, and no `finally` block runs.
