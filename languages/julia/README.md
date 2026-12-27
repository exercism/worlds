# Julia

Julia runs inside its test runner's image, `worlds/julia-test-runner`.
The runner's `bin/run-program.sh` is on the `run-program` branch of https://github.com/iHiD/julia-test-runner.
It runs `julia main.jl` with the image's own system image, and nothing more.
The image has Julia 1.13 and is built for amd64 only.

A scenario takes about 1.7 seconds on an Apple Silicon Mac, where the image is emulated.
Julia takes about 0.45 seconds of that to start, and compiles the interop layer and the student's code in the rest.
The runner has no `bin/build-program.sh`, because Julia keeps compiled code only for packages.
A trial that made the interop layer and the library into packages and compiled them once took 11 seconds to build and saved 0.4 seconds a scenario.
`julia --compile=min` runs a scenario in about 0.7 seconds by interpreting the student's code, which makes a program that does a lot of its own work much slower, so the script leaves it off.

The student's file loads a world with `include("maze.jl")`.
That file holds the world's functions in a module, such as `Maze`, and ends with `using .Maze`, so the program calls `move()` and `turn_left()` by their own names.
A program that defines its own `move` replaces the world's function from that point on, without an error.

The interop layer finds the caller's line by reading the stack for the nearest frame in a file named `main.jl`, so the student's code has to stay in that file for its lines to be reported.

The interop layer stops the program with `exit`, which `try` and `catch` can't catch, and a `finally` block doesn't run.
A function that the program registered with `atexit` still runs after the stop.

## Features

The runner's `features-list` branch, https://github.com/iHiD/julia-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
