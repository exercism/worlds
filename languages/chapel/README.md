# Chapel

Chapel runs inside its test runner's image, `worlds/chapel-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/chapel-test-runner.
`bin/build-program.sh` builds `main.chpl` once with `chpl`, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario, in about 0.12 seconds.
The build doesn't use Mason, so a program can use Chapel's own modules and no packages.

The build is slow.
It takes 8.0 to 8.5 seconds in the image emulated on a Mac, because the image is `linux/amd64` only, and the engine gives a build 10 seconds.
A program that prints one line takes 7.2 to 8.9 seconds to build there, so nearly all of that time is the compiler's own, and none of its options made the build shorter.
The build has not been timed on an x86-64 machine.

A program starts with `use Maze;`, with the world's name in place of `Maze`.
A world's functions are in camel case, such as `turnLeft()` and `canMove()`.

Each of a world's functions is an inline function with `pragma "insert line file info"`, which gives it the line of the code that calls it, and it passes that line to `Interop.exec`.
Chapel's own modules get a caller's line this way, and neither the pragma nor `__primitive("_get_user_line")` is documented for a user's code.
In a user's module the compiler obeys the pragma only on an inline function, so a new version of Chapel may change this.
If a program passes `move` to one of its own functions, the call reports the line that calls it there.
If a program defines its own `proc move()`, Chapel uses the program's function and gives no error.

Using the world's module opens the pipes and sends `program_started`, before the first line of the student's code.

`Interop.exec` stops the program with `exit`, after flushing its output.
`exit` is not an error, so no `catch` block in the student's code can catch it.

A compile error has the form `main.chpl:4: error:`, and a run-time error such as an array index out of bounds prints `main.chpl:7: error: halt reached`, so the engine marks the line of both.

## Features

The runner's `features-list` branch, https://github.com/iHiD/chapel-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/chapel-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- `build-program.sh` writes a traced copy of `main.chpl` with a rewriter that reads it through chapel-py, the bindings to Chapel's own parser that ship in the Chapel package.
  The copy keeps every line where it was.
- The program sends `@line_started` before each statement, and `@variable_changed` after each assignment, each declaration with a value, and each method call on a variable, such as `l.pushBack(4)`.
  A function sends its formals on its first line, and a serial loop sends its line and its index each time round.
- Values are shown as `writeln` prints them, so an array is `1 2 3`, and a string is in quotes.
- Inside `forall`, `coforall`, `cobegin` and `begin`, the program sends lines, and changes only to variables declared inside them.
  The tracer writes each event under a lock, because those run on several tasks.
- If the traced copy fails to compile, the build leaves the lines named in its errors untraced and tries once more, then falls back to the plain program.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/chapel-test-runner/pull/4, sits on `features-list` and adds `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` for each error `chpl` reports, with the kind `compile`, or `syntax` for the first syntax error, which also gets its columns from chapel-py.
- A halt or a failed check at run time, such as an array index out of bounds, is a `runtime` error with its line and no type.
- An uncaught error is a `runtime` error with its class as the type, on the line where it was thrown, with an `@error_frame_added` for that line and for the line where it left the program.

The runner's `stdout-per-line` branch, https://github.com/iHiD/chapel-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.

- `build-program.sh` adds `writeln`, `write` and `writef` to the end of a copy of `main.chpl`, each with `pragma "insert line file info"`, and Chapel prefers them to the standard ones.
- The program sends `@stdout_written` with the line of each print, in place of stdout.
  Writes through `stdout` itself, such as `stdout.writeln`, reach stdout with no line.

A traced build compiles the program once and loads chapel-py once, which takes about 13 seconds in the image emulated on a Mac.
The engine gives a runner's build 10 seconds, so on a Mac the traced build needs a longer limit.
The build has not been timed on an x86-64 machine.
