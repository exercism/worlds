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

The runner's `executed-lines` branch, https://github.com/iHiD/cpp-test-runner/pull/4, announces `programs.executed_lines`.

- `bin/build-program.sh` builds the code as it is, then builds it again from a copy of `main.cpp` that tree-sitter has rewritten, with a call before each statement on the statement's own line, and a watcher after each declaration.
- The program sends `@line_started` before each line of `main.cpp`, and `@variable_changed` for each local variable or parameter whose value changed since the last line.
  So a change through a reference, or by a call such as `v.push_back(4)`, is sent too.
- A function's parameters are sent on the line that names the function.
  A `for` or `while` line is sent each time it checks its condition, and a range `for` line on each pass.
- Values are text: a string as `"bob"`, a `char` as `'q'`, a container as `{1, 2}`, a map as `{"a": 1}`, and a struct or class defined in `main.cpp` as `Robot{moves: 1}`.
  Any other value shows through `<<` if it can be printed, or as `?`.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

A member changed inside a method is sent as a change to the variable that holds the object, on the caller's line.

The runner's `stdout-per-line` branch, https://github.com/iHiD/cpp-test-runner/pull/5, sits on `executed-lines` and announces `programs.stdout_per_line`.

- `std::cout` writes through a stream buffer that sends each print as `@stdout_written` with the line that is running.
  The second build links with `--wrap` for `printf`, `vprintf`, `puts` and `putchar`, which send their prints the same way.
- In `std::cout << "Start: " << greet()`, the text before the call is sent on the caller's line, `greet`'s own prints on their lines, and the rest on the caller's line again.
- Every print still reaches stdout, and the engine cuts the sent text out of it.

Only `main.cpp` is traced.
Writes to `std::cerr`, and writes through other C functions such as `fprintf(stdout, ...)`, reach stdout with no line.
If the second build fails, the runner runs the student's code as it is, and leaves those features out of `@launched`.
