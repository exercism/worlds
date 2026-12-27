# F#

F# runs inside its test runner's image, `worlds/fsharp-test-runner`.
The runner's scripts are on the `executed-lines` branch of https://github.com/iHiD/fsharp-test-runner, and they have the `executed_lines` feature.
`bin/build-program.sh` builds the folder once with MSBuild, which takes about 1.7 seconds, and leaves the program in the folder's `.build` folder.
`bin/run-program.sh` runs that program for each scenario, in about 0.07 seconds.
.NET has no hook that reports each line, so the build rewrites the compiled program to report them.
The program sends `@line_started` for each line, and one `@variable_changed` for each variable, with the line that made the change.
Only `Program.fs` is traced.
A world's functions are called with the module's name, as in `Maze.move ()`.
The module can't be opened, so a function of the student's own called `move` and the world's `Maze.move` never replace each other.
The output arrives as one block, and a compile error or an exception goes to the Output panel with the line marked.

The trace has these limits:

- A `for i in 1 .. 3 do` loop shows each change to `i` on the last line of the loop's body.
- A function that calls itself as its last step shows as a loop, with its parameters as changed variables.
- A method that changes a field of its own object shows no change on that line.
- A top-level value that the program never uses shows no change, because the compiler doesn't keep it.

## Features

The runner's `features-list` branch, https://github.com/iHiD/fsharp-test-runner/pull/3, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
