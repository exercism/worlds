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
