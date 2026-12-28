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

The runner's `structured-errors` branch, https://github.com/iHiD/julia-test-runner/pull/3, sits on `features-list` and adds `programs.structured_errors`.
`bin/run-program.sh` starts `bin/run-program.jl`, which parses all of `main.jl` before it runs any of it.

- If the code has a syntax error, the runner sends `@error_raised` with the kind `syntax`, the line, and `file`, `start_column` and `raw`, and nothing runs.
- If the program stops with an error that nothing catches, the runner sends `@error_raised` with the kind `runtime`, then one `@error_frame_added` for each place in `main.jl` that was running.
- The type is the error's type without its module, such as `MethodError` or `ErrorException`.
- A frame's function is empty at the top level, and `anonymous function` for a function with no name.

The line and the frames cover `main.jl` only.
The interop layer's stop with `exit` sends no error.

The runner's `executed-lines` branch, https://github.com/iHiD/julia-test-runner/pull/4, sits on `features-list` and adds `programs.executed_lines`.

- `bin/trace-lines.jl` parses `main.jl` and runs it one top-level statement at a time, as `include` does, with calls added to each statement's parsed code.
- The program sends `@line_started` before each line of `main.jl`, and `@variable_changed` straight after each assignment.
- A `for` line is sent each time the loop goes round, with the new value of its variable, and so is each check of a `while` condition.
- A function's parameters are sent on its signature's line each time it is called.
- A call to a function whose name ends in `!`, such as `push!(list, 2)`, sends its first argument.
- Values are written as `repr` writes them, such as `"two"` or `[1, 4, 9]`, and a function as its name or `anonymous function`.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.
- The tracer adds about 1.4 seconds to each scenario under emulation, most of it Julia compiling the tracer.

The runner's `stdout-per-line` branch, https://github.com/iHiD/julia-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.

- `bin/stdout-per-line.jl` replaces Julia's `stdout` with a stream that sends each print as `@stdout_written`, with the line of `main.jl` that printed it.
- The stream reads the stack for the line, so a print inside a function gets the function's line, and `println(greet("bob"))` gets its own line.
- One call to `print`, `println` or `display` sends one event.
- Output that bypasses Julia's `stdout`, such as `Core.println` or a subprocess, reaches stdout with no line.
