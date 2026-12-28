# Idris

Idris runs inside its test runner's image, `worlds/idris-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/idris-test-runner.
`bin/build-program.sh` builds `Main.idr` once with `idris2`, and leaves the program in the folder as `build/exec/program`.
`bin/run-program.sh` runs that program for each scenario.
The build can use Idris's `base` and `contrib` packages.
The image is built for x86-64 only, so on an Apple Silicon Mac it is built with `docker build --platform linux/amd64` and runs under emulation.

A program is the module `Main`, and it starts with `import Maze`, with the world's name in place of `Maze`.
Each of a world's functions is an `IO` action with a camelCase name, such as `turnLeft`, which is an `IO ()`, and `canMove`, which is an `IO Bool`.

## How a call gets its line

Idris has no call stack to read, so each of a world's functions is a macro.
A macro runs in the compiler at the place where the student's code names it, and `getFC` gives it that place.
`move` on line 7 becomes `Maze.moveAt 7`, and `moveAt` is the ordinary function that makes the call through `Interop.exec`.
`Interop.atLine` holds that step for every macro.
The student's file needs no `%language ElabReflection` line.

Three things follow from the macros:

- The compiler shows a macro's type as `Elab a`, and its error messages name `moveAt` where the student wrote `move`.
- In `let step = move`, the line is the line of the `let`, each time `step` runs.
- The library exports `Interop` and `Language.Reflection` to the program, because a macro only runs where both can be seen.
  So the program can see their names, such as `Name`, `Mode`, `check` and `exec`.
  If a program imports another module that has one of those names, such as `Mode` in `System.File`, it writes the name in full.

A program that defines its own `move` at the top level will not compile, because `move` could mean either one.
The error names the line that uses it.

## Stopping the program

Idris runs no code when a module loads, so the interop layer opens the pipes and sends `program_started` on the first call.
One mutex guards both pipes, so calls from several threads take turns.

`Interop.exec` stops the program with `exitWith`, after flushing its output.
`exitWith` throws nothing, so no code of the student's runs after it and none can catch it.

## Errors

A compile error has the form `Main:8:14--8:21`, and `error_line` in `config.json` reads its line.
After a syntax error, the compiler also prints `Undefined name unsafePerformIO` for a place it calls `(Interactive)`, which says nothing about the student's code.

Idris checks that `main` covers every input and stops the build if it doesn't, so a run-time crash needs a function marked `partial`.
Such a crash prints `ERROR: Unhandled input for Main.crash at Main:7:1--7:26` to the program's output, with the line where the function is defined, and the engine marks no line for it.

## Features

The runner's `features-list` branch, https://github.com/iHiD/idris-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/idris-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- `bin/build-program.sh` builds the code as it is, then again with the student's declarations wrapped in `%runElab instrument <shift> `[ ... ]`.
  The compiler hands them to the runner's `trace/WorldsTrace.idr` as data, which adds the tracer's calls with every line where it was.
- The program sends `@line_started` before each statement of a `do` block, and when a function clause, case alternative, `if` branch, `let` or lambda body on its own line runs.
- It sends `@variable_changed` for names bound by `<-` and `let`, and by the patterns of function clauses, case alternatives and lambdas.
  The value is its `show`, cut at 200 characters, and a value with no `Show` implementation is left out.
- In an IO function the events come when the code runs, and in a pure function when Idris works out the value.
- Interfaces, implementations and pragmas can't be quoted, so their code isn't traced.
  If the traced copy doesn't build, for example because of a `do` block in `Maybe` inside an IO function, the plain program runs and `@launched` leaves the feature out.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The tracer sends its events with `Interop.event`, which writes a line on the calls pipe under the same lock as the world calls.

The runner's `stdout-per-line` branch, https://github.com/iHiD/idris-test-runner/pull/4, sits on `executed-lines` and adds `programs.stdout_per_line`.
The traced copy swaps `putStr`, `putStrLn`, `print`, `printLn` and `putChar` for versions that send `@stdout_written` with the line that names them.
Other writes, such as `fPutStrLn stdout`, go to stdout with no line.

The runner's `structured-errors` branch, https://github.com/iHiD/idris-test-runner/pull/5, sits on `features-list` and adds `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` for each error in `Main.idr`, read from the compiler's text, with the line, the message, and `file`, `start_column`, `end_line`, `end_column` and `raw`.
  Idris has no error codes, so the type is empty.
  A parse error has the kind `syntax`, and only the first one is sent.
  The rest have the kind `compile`.
- If the program crashes, the runner turns its `ERROR:` line into `@error_raised` with the kind `runtime`.
  A function with no clause for its input gives the line where its clauses start and one `@error_frame_added`.
  Dividing an `Int` by zero gives the message `Division by zero` and no line.
