# Wren

Wren runs inside its test runner's image, `worlds/wren-test-runner`.
The runner's `bin/run-program.sh` is on the `run-program` branch of https://github.com/iHiD/wren-test-runner (https://github.com/iHiD/wren-test-runner/pull/1).
It runs `wrenc main.wren` and connects the two pipes to the program.
The image has Wren Console 0.3.1, which runs Wren 0.4, and it is built for x86-64 only.
Nothing is built, and a scenario takes about 0.1 seconds under emulation on a Mac.

A world is a class with static methods in camelCase, such as `Maze.turnLeft()` and `Maze.canMove()`.
The student's file loads it with `import "./maze" for Maze`.
The Space Invaders world is `import "./space_invaders" for SpaceInvaders`.
A program that defines its own `Maze` class or variable won't compile, and the error names the line.

Wren Console's `File` reads and writes at an offset, and a named pipe refuses that, so a Wren program can't open the pipes itself.
The runner's script connects them:

- The replies pipe is the program's stdin, and the interop layer reads each reply with `Stdin.readLine()`.
  A program's own `Stdin.readLine()` takes a reply that was meant for a call.
- The interop layer writes each call to stderr after the character U+001E, and the script passes that line to the calls pipe.
  Everything else on stderr stays on stderr.

The interop layer finds the caller's line with Wren Console's `mirror` module, by taking the innermost frame in `main.wren`.
A call made from another of the student's modules is reported on the line of `main.wren` that led to it.
Standard Wren has no `mirror` module, so the layer runs on Wren Console only.

The interop layer stops the program with `Process.exit`, and a `Fiber.try()` around the call doesn't catch it.

Wren Console prints a run-time error's frames from the outermost to the innermost.
The `error_line` in `config.json` takes the last frame in `main.wren`, and the first error of a compile error.

## Features

The runner's `features-list` branch, https://github.com/iHiD/wren-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.
