# C++

C++ runs inside its test runner's image, `worlds/cpp-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/cpp-test-runner.
`bin/build-program.sh` builds every `.cpp` file in the folder once with `g++ -std=c++17 -Wall -Wextra -Wpedantic`, in about 0.4 seconds, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario, in a few milliseconds.
The compiler's warnings come back at the start of each scenario's error output.

Each of a world's functions is an ordinary function in the world's header.
Its last parameter is an `interop::Caller`, and its default value is the line of the code that makes the call, read with `__builtin_LINE()`.
An `int` doesn't convert to an `interop::Caller`, so `move(3)` doesn't compile.
A call through a pointer to `move` has no default value to use, so it has to pass `interop::Caller::here()` itself.
A program that defines its own `move()` will not compile, because a call to `move()` could mean either function.

`interop::exec` stops the program with `std::_Exit`, after flushing its output.
Nothing in the student's code can stop that: no `catch` block, destructor or `atexit` handler runs.

## Features

The runner's `features-list` branch, https://github.com/iHiD/cpp-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/cpp-test-runner/pull/3, also announces `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` with the kind `compile` for each error g++ reports, with the line, and `file`, `start_column`, `end_line`, `end_column` and `raw`.
  g++'s SARIF output gives the positions.
- If an exception reaches `std::terminate`, the runner sends `@error_raised` with the kind `runtime`, the exception's type, such as `std::invalid_argument`, and its `what()`, then one `@error_frame_added` for each place in `main.cpp` that was running.
- If the program crashes, the type is the signal, such as `SIGSEGV`.
  If an `assert` fails, the type is `SIGABRT` and the message is `Assertion failed:` and the assertion.

The line and the frames cover `main.cpp` only.
