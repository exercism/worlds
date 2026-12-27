# Lean

Lean runs inside its test runner's image, `worlds/lean-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/lean-test-runner.
`bin/build-program.sh` builds `Main.lean` once, with the modules it imports from the folder, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario.
The build runs `lean` and `clang` directly, without Lake, as the runner's own `bin/fast-run.sh` does.
The image has Lean's `Init` and `Std` libraries.
It has no `Lean` library, so a program can't `import Lean`, and can't use Mathlib or any other package.

A program starts with `import Maze`, with the world's name in place of `Maze`.
Each of a world's functions is an `IO` action with a camelCase name, such as `turnLeft`, which is an `IO Unit`, and `canMove`, which is an `IO Bool`.
So `if ← canMove then move` and `while ← isAlienAbove do shoot` work inside a `do` block.

## How a call gets its line

Lean has no call stack to read.
Each of a world's functions has one extra argument, `caller`, which Lean fills in by itself wherever the student's code names the function.
Its default is `by exact interop_caller%`, and Lean runs that at the place of the call.
`interop_caller%` is a macro in the interop layer.
A macro can see how many bytes into the file it is, and it has no way to read the file, so it can't turn that into a line.
So `Interop.lean` holds a copy of `Main.lean`, taken with `include_str` when it is built, and `Interop.exec` counts the lines up to the call when the program runs.

Four things follow:

- `#check move` shows the type `(caller : Interop.Caller := by exact interop_caller%) → IO Unit`.
- `move 3` is a type error that names `Interop.Caller`.
- In `let step := move`, the line is the line of the `let`, each time `step` runs.
- A call made from another file of the student's gets the line with the same byte count in `Main.lean`, which is the wrong line.

A program that defines its own `move` at the top level will not compile, and the error is on the line of that definition.

## Stopping the program

Lean runs a file's `initialize` blocks in the compiler too, each time another file imports it.
So the interop layer opens the pipes and sends `program_started` on the first call.
One mutex guards both pipes, so calls from several tasks take turns.

`Interop.exec` stops the program with `IO.Process.exit`, after flushing its output.
It throws nothing, so no `try`, `catch` or `finally` in the student's code runs.

## Errors

A compile error has the form `./Main.lean:5:2: error: ...`, and `error_line` in `config.json` reads its line.
A warning has the same form with `warning` in place of `error`.
If the build works, its warnings come back at the start of each scenario's error output.

An exception that nothing catches prints `uncaught exception: ...` with no line, and the program exits with 1.
If the build also gave a warning, the engine marks the warning's line for that exception, which is the wrong line.

A panic, such as `xs[5]!` on a shorter array, prints a message and a backtrace with no line numbers, and the program carries on with a default value.

Lean runs `#eval` in the compiler, where there are no pipes.
An `#eval` that calls one of a world's functions is a compile error on its line, which says that a world's functions only work while a scenario is running.
An `#eval` that never ends uses up the build's 10 seconds.

## Features

The runner's `features-list` branch, https://github.com/iHiD/lean-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
