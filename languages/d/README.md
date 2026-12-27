# D

D runs inside its test runner's image, `worlds/d-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/d-test-runner.
`bin/build-program.sh` builds `main.d` once with `dmd -i -g`, along with the modules in the folder that it imports, and leaves the program in the folder as `program`.
The build takes about 0.5 seconds in the image emulated on a Mac, because the image is `linux/amd64` only.
`bin/run-program.sh` runs that program for each scenario, in about 0.07 seconds.
The compiler's warnings come back at the start of each scenario's error output.
The build doesn't use Dub, so a program can use D's standard library and no packages.

A program starts with `import maze;`, with the world's name in place of `maze`.
A world's functions are in camel case, such as `turnLeft()` and `canMove()`.

Each of a world's functions is an ordinary function in the world's module.
Its last parameter is an `interop.Caller`, and its default value is `Caller.here()`, which reads `__LINE__` on the line of the code that makes the call.
An `int` doesn't convert to a `Caller`, so `move(3)` doesn't compile.
A call through a pointer to `move` has no default value to use, so a program wraps the call in its own function, such as `() => move()`.
If a program defines its own `move()`, D uses the program's function and gives no error.
`std.algorithm` has its own `move`, which takes arguments, and a program that imports it can still call the world's `move()`.

Importing the world's module opens the pipes and sends `program_started` from a module constructor, before `main` runs.

`interop.exec` stops the program with `_exit`, after flushing its output.
Nothing in the student's code can stop that: no `catch`, `finally` or `scope (exit)` block runs, and no destructor or module destructor.

A compile error has the form `main.d(6): Error:`, so the engine marks its line.
An uncaught exception prints `main.d(8)` if the program threw it, and the stack trace has `./main.d:8` if D's library threw it, so the engine marks the line of both.
A crash from a signal, such as reading through a `null` pointer, has no line.

## Features

The runner's `features-list` branch, https://github.com/iHiD/d-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.
