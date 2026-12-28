# Unison

Unison runs inside its test runner's image, `worlds/unison-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/unison-test-runner.
`bin/build-program.sh` builds the folder once with UCM 1.0.2, in about 2 seconds, and leaves the program in the folder as `build/program.uc`.
`bin/run-program.sh` runs it with `ucm run.compiled` for each scenario, in about 0.3 seconds.
Both times are from an x86-64 image emulated on an ARM Mac, because UCM's Linux release is x86-64 only.

Unison code lives in a codebase, not in files that a compiler reads.
So the build copies the image's codebase, which holds the `base` and `json` libraries, and runs a UCM transcript on the copy.
The transcript loads `interop.u` and the world's library as one file and adds them, loads `main.u` and adds it, and compiles `main`.
A program can use `base` 6.3.1 and `json` 1.3.5, as a solution on the Unison track can.

## What a program looks like

A world is an ability, such as `Maze`, and each of the world's functions is one of its requests.
A request has a camelCase name and no brackets: `move`, `turnLeft`, and `if canMove then move else turnLeft`.
A function that returns a boolean keeps its name.
A number is an `Int`, so a program writes it with a sign, as in `+3`.

`Maze.run` is the ability's handler.
It takes the program as a delayed block and passes each request to the engine, so a program is `main = do Maze.run do`, followed by the code, as the starter has it.
A function of the student's own that uses the world says so in its type, as in `walk : Nat ->{Maze} ()`.
The block that `Maze.run` takes can also print and raise, because `main` is `'{IO, Exception} ()`.

A program that defines its own `move` at the top level uses its own wherever it writes `move`, with no error.
`Maze.move` is still the world's.

## How a call finds its line

Unison gives a function no way to learn the line it was called from, and a running program has no line numbers at all.
So each world's ability has one more request, `atLine`, which gives the next request its line.
The build script builds `main.u` as the student wrote it first, so every error shows the student's own text.
Then it runs `files/preprocess.awk`, which prints a copy of `main.u` with `move` on line 7 rewritten into `(let Maze.atLine 7; Maze.move)`, and builds that copy.

The line is where the request is named, and that isn't always where it runs.
In `walk steps = repeat steps do move`, every move reports the line of that definition.

The awk script reads the code as text and not as Unison, which has these costs:

- It leaves alone a name that `main.u` defines at the top level, a line that starts with `use`, comments and text.
- A parameter or a variable named after a request, such as `step canMove = ...`, is rewritten too, and the copy doesn't compile.
  The build then uses the program it built from the code as it was written, and every call in it reports line 0.
  The same happens to a program that writes its own handler for the world's ability.
- Only `main.u` is rewritten.
- A student who builds the folder by hand, without the script, gets line 0 for every call.

## Running and stopping

The handler opens both pipes when `Maze.run` starts, sends `program_started`, and keeps the pipes for the whole run.
A program that never calls `Maze.run` sends nothing.

Unison has no function that exits a program.
When the engine replies `done` or `error`, the handler drops the rest of the block it was given, and `Maze.run` returns.
The student's code can't catch that, because nothing is raised.
Two things follow from it:

- The program ends with exit code 0 after an error from the world, not 1.
  The engine reads the error from its own reply, so the scenario still fails with the world's message on the right line.
  An exception was the other way to stop, and UCM prints an exception that nothing catches into the program's output, as a block of several lines.
- Code that `main` has after `Maze.run` still runs.

## Errors and output

- A compile error comes back as UCM words it, with the line of the code in the form `    4 |   moev`.
  `error_line` in `config.json` reads the line from that, and takes the first one, so an error that shows two lines of code is marked on the first.
- A parse error at the end of a block is often reported on the line after the last one.
- A run-time error has no line, because a compiled Unison program has none.
  UCM prints an exception that nothing catches into the program's output, not the error output, and exits with 1.
- `printLine` prints, and the output arrives as one block at the end.
  The interop layer sets the output to line buffering, so a program that is stopped after 10 seconds keeps the lines it printed.

## The image

The fork's own Dockerfile builds the image unchanged, as an x86-64 image.
It needs the network while it builds, to download UCM and install `base` and `json` into the image's codebase.

## Features

The runner's `features-list` branch, https://github.com/iHiD/unison-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

Each of the three feature branches below writes its events with `bin/worlds/events.u`, which opens the calls pipe on the first event and keeps that handle for the run, so the events and the calls reach the engine in order.
Each one builds a changed copy of `main.u` after the plain build.
If a copy doesn't compile, the build uses the one before it, and the run announces only the features of the copy it runs.

The runner's `executed-lines` branch, https://github.com/iHiD/unison-test-runner/pull/3, announces `programs.executed_lines`.

- A compiled Unison program keeps no line numbers, so `bin/worlds/lines.awk` writes a copy of `main.u` with new lines in it.
  Before each statement of a block, on a line of its own, the copy has `_ = Worlds.line 7`, and after a statement that binds `x`, it has `_ = Worlds.var 7 "x" x`.
- A function's parameters are sent with the line of its definition, before its first line.
- The condition of an `else if`, and the code of an inline `else`, send their own line.
- The tracer is pure, through `unsafe.coerceAbilities`, so the copy calls it in any function without changing its type.
- Values are shown with `Debug.toDebugText`, on one line, such as `Some (Circle 2)` or `[1, 2]`.
  The build looks up the hash of each constructor that `main.u` declares, and of `Some`, `None`, `Left` and `Right`, because a compiled program shows a constructor by its hash.
- A top-level value with no parameters runs while the build adds it, so its lines aren't sent, apart from code inside a `do`.
- After 10,000 lines the program sends `@lines_stopped` and sends no more lines or variables.

The runner's `structured-errors` branch, https://github.com/iHiD/unison-test-runner/pull/4, announces `programs.structured_errors`.

- If the program doesn't compile, the build sends UCM's error as `@error_raised`, with its line, UCM's words as the message, `start_column` and `end_column`, and `raw`.
  The columns come from the colours of an interactive UCM, which loads the program a second time.
- The kind is `syntax` if UCM's parser reported the error, and `compile` for the rest.
  UCM reports one error for each load.
- The build compiles `Worlds.main`, which runs `main` inside `catchAll`.
  If a failure ends the program, it sends `@error_raised` of the kind `runtime`, with the failure's type, such as `ArithmeticFailure`, and its message, and the program exits with 1.
- On that branch a runtime error has no line and no frames, because a compiled program has no line numbers and a failure has no stack.
  With `executed-lines` merged too, it has the line that was running.

The runner's `stdout-per-line` branch, https://github.com/iHiD/unison-test-runner/pull/5, announces `programs.stdout_per_line`.

- `bin/worlds/stdout.awk` rewrites `printLine` on line 7 into `(Worlds.printLine 7)`, and `print` into `(Worlds.print 7)`, in the same way as `files/preprocess.awk`, so each print sends its text as `@stdout_written` with its line, in place of printing it.
- A write that doesn't go through those two, such as `putText stdOut`, still reaches the output, with no line.
