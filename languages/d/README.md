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

The runner's `executed-lines` branch, https://github.com/iHiD/d-test-runner/pull/5, announces `programs.executed_lines`.

- `bin/build-program.sh` builds the code as it is, then builds it again from a copy of `main.d` that the runner's instrumenter has rewritten with DMD's own parser, keeping every statement on its line.
- The program sends `@line_started` before each statement of `main.d`, in functions and in lambdas with a body in braces.
  Before each statement it checks every variable in scope, and sends `@variable_changed` for each one whose value changed, so a change made through a `ref` parameter or a method call is sent too.
- A function's parameters are sent on its first line.
  A `foreach` or `for` line is sent each time the loop goes round, with the loop's variables.
- Values are D's `format("%s")`, with strings and characters quoted, cut at 200 characters.
  Ranges other than arrays, and functions, aren't sent, because formatting a range runs its code.
- The tracer's calls sit in `debug(worlds)` blocks, so they also work in `pure`, `nothrow`, `@nogc` and `@safe` functions, and code that runs while compiling sends nothing.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.
- If the copy doesn't build, the runner runs the student's code as it is, and leaves the feature out of `@launched`.

The runner's `structured-errors` branch, https://github.com/iHiD/d-test-runner/pull/4, announces `programs.structured_errors`.

- If the code doesn't compile, the build runs `dmd` again with `-vcolumns` and sends one `@error_raised` for each error, with the line, `file`, `start_column` and `raw`.
  If DMD's own parser can't parse `main.d`, the kind is `syntax` and only the first error is sent.
  Otherwise each error is of the kind `compile`.
- Every program is linked with `-L--wrap=_d_run_main`, so the runner's code runs the student's `main` inside a `try`.
  If an exception escapes `main`, the program sends `@error_raised` with the kind `runtime` and the exception's type, such as `core.exception.ArrayIndexError`, then one `@error_frame_added` for each place in `main.d` in its stack.
- A read through `null` is sent as a `core.exception.NullPointerError`.

The runner's `stdout-per-line` branch, https://github.com/iHiD/d-test-runner/pull/3, announces `programs.stdout_per_line`.

- The build compiles a copy of `main.d` that imports the runner's `worlds_stdio` in place of `std.stdio`.
  That module re-exports `std.stdio`, and its own `write`, `writeln`, `writef` and `writefln` take the calling line as a template parameter (`int line = __LINE__`).
- Each of those prints sends `@stdout_written` with its line, in place of writing to stdout.
  Writes that bypass them, such as `stdout.writeln` or `std.stdio.writeln`, reach stdout with no line.
