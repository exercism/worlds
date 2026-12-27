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
