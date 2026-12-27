# Raku

Raku runs inside its test runner's image, `worlds/raku-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/raku-test-runner.
`bin/build-program.sh` runs `raku -I. -c main.raku` once, which checks `main.raku` and precompiles the modules it uses into a `.precomp` folder next to them.
`bin/run-program.sh` runs `raku -I. main.raku` for each scenario, which loads the precompiled modules.
The image has Rakudo Star 2026.09 on MoarVM.

Inside the container the build takes about 0.7 seconds and a scenario about 0.2 seconds, of which 0.12 seconds is Raku starting.
With no precompiled modules a scenario takes about 0.75 seconds.
Raku precompiles a module by itself the first time a program uses it, so with no build script the first scenario would take 0.75 seconds and the later ones 0.2 seconds.
Raku has no way to precompile `main.raku` itself, so every scenario compiles it again.

A world is a module with a PascalCase name, such as `SpaceInvaders`, and the student's file loads it with `use Maze;`.
The module exports the world's functions with hyphens in their names, such as `turn-left` and `can-move`.
A function that says yes or no returns a `Bool`.
A function with no arguments can be called as `move;` or `move();`.
In a condition it needs its brackets, as in `if can-move() {`, because Raku reads a block after a bare name as its argument.
Raku has its own `move`, which moves a file, and the maze's `move` takes its place in a file that has `use Maze;`.
A program that defines its own `sub move` will not compile, and Raku reports "Redeclaration of symbol '&move'" on line 1.

## How a call finds its line

The interop layer reads the call stack with `Backtrace.new` and takes the nearest frame in `main.raku`, so the student's code has to stay in that file for its lines to be reported.
A statement written over several lines is reported on its first line.
One lock guards both pipes, so calls from a `start` block or another thread take turns.

## Stopping the program

Raku loads `Interop.rakumod` while it compiles `main.raku`, and the build compiles `main.raku` without running it.
So the interop layer opens the pipes and sends `program_started` on the first call.
The build script removes the pipes' paths, so a world's function called from a `BEGIN` block is a compile error on its line.

The interop layer stops the program with `exit`.
No `try`, `CATCH` or `CONTROL` block catches it, and no `LEAVE` block runs.
An `END` block still runs after the stop.

## Errors

A compile error has the form `at main.raku:5`, or `used at line 5` for a name that doesn't exist, and a run-time error has `at main.raku line 5`.
`error_line` in `config.json` reads all three.
Raku finds a misspelt function when it compiles, so the build reports it and no scenario runs.
For a missing `)` or `}`, Raku reports the line where it gave up, which is often the last line of the file.

A warning, such as "Useless use of constant integer 42 in sink context", has the same form as a compile error.
The build script prints nothing when the build works, and each scenario prints the warning, because each one compiles `main.raku`.
If the program then stops with a run-time error, the engine marks the warning's line, because it comes first in the output.

## Features

The runner's `features-list` branch, https://github.com/iHiD/raku-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
