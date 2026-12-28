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

The three feature branches below run `wrenc-worlds`, which is Wren Console 0.3.1 built from source in the image with the patches in the runner's `wrenc-worlds/` folder.
The tests keep the released `wrenc`.
Every event goes to stderr after U+001E, like the interop layer's calls, so the script passes events and calls to the calls pipe in the order they happened.

The runner's `executed-lines` branch, https://github.com/iHiD/wren-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- The Wren VM runs a hook before every instruction, and the patch sends `@line_started` each time a new line of `main.wren` starts.
  `import` lines, lines that hold only braces or `else`, and the jump over an `else` are left out.
- The patch keeps the names of locals, which Wren otherwise throws away after compiling.
  Before the next line starts, it sends `@variable_changed` for each local and top-level variable whose value changed, shown as Wren's `toString` shows it, with strings in quotes.
  A function's parameters are sent with its first line, and a variable set from a function's result is sent on the caller's line, after the function's lines.
- Instance fields (`_x`) aren't sent, and a `break` or `continue` alone on a line gets no step.
- After 10,000 lines the hook sends `@lines_stopped` and the program carries on.

The runner's `stdout-per-line` branch, https://github.com/iHiD/wren-test-runner/pull/4, sits on `executed-lines` and adds `programs.stdout_per_line`.

- Every print is sent as `@stdout_written` with the line of the innermost call in `main.wren`, and doesn't reach standard output.
  Wren has no tail calls, so `System.print(greet("bob"))` names its own line.
- The text of a `System.print` and its new line are sent as one event.

The runner's `structured-errors` branch, https://github.com/iHiD/wren-test-runner/pull/5, sits on `executed-lines` and adds `programs.structured_errors`.

- Each compile error in `main.wren` is sent as `@error_raised` with its line, its column, and the text Wren prints as `raw`.
  The lexer's errors and the parser's "Expect ..." errors are of the kind `syntax`, and the rest, such as "Variable is used but not defined", of the kind `compile`.
  Wren keeps compiling after an error, so nothing after the first syntax error is sent.
- A runtime error is sent as `@error_raised` of the kind `runtime`, with the line of the innermost frame in `main.wren`, then one `@error_frame_added` for each frame in `main.wren`, innermost first.
  Wren's runtime errors have no class, so the type is empty.
