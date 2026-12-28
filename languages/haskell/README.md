# Haskell

Haskell runs inside its test runner's image, `worlds/haskell-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/haskell-test-runner.
`bin/build-program.sh` builds `Main.hs` once with `ghc -O0`, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario.
The build uses GHC on its own, without Stack, so a program can use the packages that come with GHC, such as `containers` and `text`, and none of the test runner's other packages.
The compiler's warnings come back at the start of each scenario's error output.

A program starts with `import Maze`, with the world's name in place of `Maze`.
Each of a world's functions is an `IO` action with a camelCase name, such as `turnLeft :: IO ()` and `canMove :: IO Bool`.
A program that defines its own `move` at the top level will not compile, because `move` could mean either one.

Each of a world's functions has a `HasCallStack` constraint, which gives `Interop.exec` the line of the student's code that names the function.
In `replicateM_ 3 move` that is the line of the `replicateM_`, each of the three times.

Haskell runs no code when a module loads, so the interop layer opens the pipes and sends `program_started` on the first call.
One `MVar` holds both pipes, so calls from several threads take turns.

`Interop.exec` stops the program with `exitImmediately`, after flushing its output.
It throws no exception, so no `catch`, `finally` or `bracket` in the student's code runs.

## Features

The runner's `features-list` branch, https://github.com/iHiD/haskell-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/haskell-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- `bin/build-program.sh` builds the code as it is, then again with a GHC source plugin that adds tracer calls to the parsed `Main.hs`.
  Every line and column of the student's code stays where it was.
- The program sends `@line_started` before each statement of a `do` block, and when a function clause, case alternative, lambda or `if` branch on its own line runs.
  A pure value sends its line when Haskell computes it.
- It sends `@variable_changed` for names bound by `<-`, by `let` in a `do` block, and by the patterns of function clauses, case alternatives and lambdas.
  The value is its `show`, such as `Just 6` or `True`, cut at 200 characters.
  A `let` value is computed at the `let`, so the step-through shows it on the line that sets it.
- If a value has no `Show` instance, the build drops the values on the lines GHC names and tries again, then falls back to the plain program.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

Only `Main.hs` is traced. Changes through an `IORef` send nothing.

The runner's `structured-errors` branch, https://github.com/iHiD/haskell-test-runner/pull/4, sits on `features-list` and adds `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` for each error, from GHC's `-ddump-json`, with GHC's code as the type (such as `GHC-88464`), the line, and `file`, `start_column`, `end_line`, `end_column` and `raw`.
  A parser error has the kind `syntax`, and the rest have the kind `compile`.
- If an exception escapes `main`, the program sends `@error_raised` with the kind `runtime` and the exception's type (such as `ErrorCall`), then one `@error_frame_added` for each place in the student's files on the call stack.
  An exception with no place, such as `div` by zero, has no line.

The runner's `stdout-per-line` branch, https://github.com/iHiD/haskell-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.

- The build puts a `Prelude` and a `System.IO` on GHC's search path, whose print functions take `HasCallStack`, so each print sends `@stdout_written` with the line that called it.
  The student's file is unchanged.
- `putStr`, `putStrLn`, `print`, and `hPutStr`, `hPutStrLn` and `hPrint` on `stdout` are caught. A print in a helper has the helper's line.

Writes through `Text.Printf.printf` go to stdout with no line.
