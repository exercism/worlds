# Crystal

Crystal runs inside its test runner's image, `worlds/crystal-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/crystal-test-runner.
`bin/build-program.sh` builds `main.cr` once with `crystal build`, in about 1.1 seconds, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario, in about 0.01 seconds.
The compiler keeps the object files of each program in a cache folder named after the program's path.
The image holds the object files of a small program, and the build script copies them into a new program's cache folder, so the compiler doesn't compile the standard library again.
Without that copy the build takes about 3.3 seconds.
A program can use the standard library and no shards.

A program starts with `require "./maze"`, with the world's name in place of `maze`.
A world's functions are top-level methods, as they are in Ruby.
A function that returns a boolean loses its `is_` and gains a question mark, so `is_alien_above` is `alien_above?`.

Each of a world's functions takes the caller's line as a last argument with the default `__LINE__`.
Crystal fills that default in where the call is written, so every call carries the line of the student's code that made it.
If a program passes a number of its own, such as `move(3)`, the call reports that number as its line.
If a program defines its own `move` with no arguments, Crystal uses the program's method in place of the world's and gives no error.

The interop layer opens the pipes and sends `program_started` when the world's file is required.

`Interop.exec` stops the program with `Process.exit`, after flushing its output.
The student's code can't rescue that, and no `ensure` block or `at_exit` handler runs.

A compile error has the form `In main.cr:4:9`, and the engine marks its line.
An exception that nothing rescues prints a trace with `from main.cr:6:6` in it, and the engine marks that line.
If the trace has no line from the student's file, the engine marks the line of the standard library's own `main.cr`, which is the wrong line.

## Features

The runner's `features-list` branch, https://github.com/iHiD/crystal-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
