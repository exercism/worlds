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

The runner's `executed-lines` branch, https://github.com/iHiD/raku-test-runner/pull/3, sits on `features-list` and also announces `programs.executed_lines`.

- Before each statement of `main.raku` runs, the runner sends `@line_started`.
- When a statement declares a variable with a value, assigns to one, or uses `++` or `--` on one, it sends `@variable_changed` with the name and its sigil, such as `$total`, and the value as `.raku` shows it, cut to 100 characters.
- Each time a sub, a method or a loop's block starts, its line starts again and its parameters are sent.
- After 10,000 lines the runner sends `@lines_stopped`, and the program carries on without being traced.

Rakudo has no hook that is called on each line, so the build parses `main.raku` with RakuAST and writes a copy to `.trace/main.raku` with calls put in on the statements' own lines.
The runner runs that copy as `main.raku` from `.trace`, so errors name the same lines.

The runner's `structured-errors` branch, https://github.com/iHiD/raku-test-runner/pull/4, sits on `features-list` and also announces `programs.structured_errors`.

- If `main.raku` doesn't compile, the build sends `@error_raised` for each error, with the kind `syntax` for an `X::Syntax` error and `compile` for any other, the line, the class as the type, and `file` and `raw`.
- If the program stops with an error that nothing catches, the runner sends `@error_raised` with the kind `runtime` and the exception's class, then one `@error_frame_added` for each place in `main.raku` that was running, with the sub's name.

Rakudo hands such an error to the class named by `RAKU_EXCEPTIONS_HANDLER`, and then prints it as always.

The runner's `stdout-per-line` branch, https://github.com/iHiD/raku-test-runner/pull/5, sits on `features-list` and also announces `programs.stdout_per_line`.

- Each call to `print`, `say`, `put` or `printf` reaches the engine as `@stdout_written`, with the line of `main.raku` that printed it and the text, in order with the world's calls.
- A print inside a sub names the line in the sub, and a print from another file names the line in `main.raku` that led there.
- The text goes to the pipe in place of the program's output.

The runner loads a module with `-M` that puts its own handle in place of `$*OUT`.
