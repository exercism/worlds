# Pony

Pony runs inside its test runner's image, `worlds/pony-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/pony-test-runner.
`bin/build-program.sh` builds the folder's package once with `ponyc`, along with the packages in the folder that it uses, and leaves the program in the folder as `program`.
The build takes about 1.5 seconds.
`bin/run-program.sh` runs that program for each scenario, in about 0.02 seconds.
A program can use the packages that come with Pony and no others.

## The packages

In Pony a folder is a package, so the world's library and the interop layer are each a folder next to `main.pony`.
The library is `maze/maze.pony`, with the world's name in place of `maze`, and the interop layer is `interop/interop.pony`.
The interop layer is listed under `extra` in `config.json`, because a file in `files/` can't go in a folder of its own.

## The world is an object made from `Env`

A Pony program starts in the constructor of its `Main` actor, which is given an `Env`.
Pony has no global way to open a file: a program opens one with a `FileAuth`, which it can only make from `env.root`.
So a world is a class, and a program makes it once from its `Env`:

```
use "maze"

actor Main
  new create(env: Env) =>
    let maze = Maze(env)
    maze.move()
```

The class has the world's name in Pascal case, such as `SpaceInvaders`.
Its functions are in Pony's snake case, such as `maze.turn_left()` and `maze.can_move()`.
The world's constructor makes an `Interop`, which reads the two pipes' paths from `env.vars`, opens them through `FileAuth(env.root)` and sends `program_started`.
A program that never makes the world sends nothing.
A function of the program's own that uses the world takes it as a parameter, such as `fun walk(maze: Maze, steps: USize)`.
A program's own `move` and the world's `maze.move` are different names, so neither replaces the other.
A world's functions are `fun ref`, so a program calls them on a `ref` world, which stays in the actor that made it.

The library template puts `do_` in front of a function named after a Pony keyword, and a prime after an argument named after one.
No function in the two worlds needs either.

## Each call waits for its reply

`Interop.exec` writes the call to one pipe and reads the other pipe until the reply arrives, inside the behaviour that made the call.
So a program reads like one in any other language: `if maze.can_move() then maze.move() end`.
Pony's own way would be to send a message and get the answer in a later behaviour.
While a call waits, the actor that made it holds one of the runtime's scheduler threads.

A program that solves a maze in a `while true` loop stays in one behaviour for the whole run.
Pony collects an actor's garbage between its behaviours, so that program's memory is freed only when it ends.

Pony's `File.open` refuses to open a named pipe, so the interop layer opens both pipes with `File.create`, for reading and writing.
That works on Linux and macOS.

## How a call finds its line

Each of a world's functions has a last parameter `loc: SourceLoc = __loc`, which Pony fills in with the place in the code that makes the call.
`Interop.exec` sends that place's line.
A number isn't a `SourceLoc`, so `maze.move(3)` doesn't compile.
A call through a partial application, such as `let step = maze~move()` and `step()`, reports the line that has `step()`.

## Stopping the program

`Interop.exec` stops the program with C's `_exit`, from inside the behaviour that made the call.
Nothing in the student's code can catch that, and no `then` block or `_final` function runs.

`env.out` is an actor, so `env.out.print` only sends it a message.
Another scheduler thread writes the text while the program carries on, and the interop layer waits 5 milliseconds before it stops the program so that the last prints get out.
Pony starts one scheduler thread for each processor core it is allowed to use.
On a machine or container with one core, nothing a program prints appears if a world call stops the program, because the only thread is still inside the program's behaviour.

## Errors

A compile error has the form `main.pony:8:9: can't find declaration of 'jump'`, so the engine marks its line.
Pony has no uncaught exceptions: the compiler makes a program handle every `error`, and dividing a whole number by zero gives 0.
A crash from a signal, such as one caused by a C call, has no line.

## Features

The runner's `features-list` branch, https://github.com/iHiD/pony-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.
Three branches on it add the other `programs` features, each with a ponyc plugin.
ponyc loads a plugin with `--plugin`, and hands it the parsed program after the syntax pass.
The plugins use ponyc's internal headers, so the image builds them against ponyc's source at its own version.

- `executed-lines`, https://github.com/iHiD/pony-test-runner/pull/3, adds `programs.executed_lines`.
  Its plugin adds calls to a line tracer to the parsed `main.pony`, copied from Pony templates, so every line comes from the student's own code.
  The program sends `@line_started` before each statement, and `@variable_changed` after each assignment and after a method call on a variable.
  Each method sends its parameters on its own line.
  Strings, numbers, Bools, None and arrays of those are shown as Pony writes them, and other values, such as the world, send no change.
  After 10,000 lines the program sends `@lines_stopped` and stops tracing.
  If the traced build fails, the plain program runs untraced.
- `stdout-per-line`, https://github.com/iHiD/pony-test-runner/pull/4, adds `programs.stdout_per_line`.
  Its plugin sends each `X.out.print(...)`, `write`, `printv` and `writev` in `main.pony` through a class that writes `@stdout_written` with the print's line straight to the calls pipe.
  So hooked prints keep their place among the world calls, which `env.out` alone can't do.
  A print through another name, such as `let o = env.out`, still goes to stdout.
- `structured-errors`, https://github.com/iHiD/pony-test-runner/pull/5, adds `programs.structured_errors`.
  Its plugin reads ponyc's list of errors when ponyc unloads it, and the build sends each as `@error_raised` with its line, column, message and the compiler's text.
  If the program has a syntax error, only the first one is sent.
  A crash from a signal is sent as a `runtime` error with no line.
