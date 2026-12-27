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

The runner's `stdout-per-line` branch, https://github.com/iHiD/fsharp-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.
`bin/run-program.sh` names a startup hook from the runner's `stdout-per-line/` folder in `DOTNET_STARTUP_HOOKS`, and the hook replaces `Console.Out` before the program starts.
Each write sends one `@stdout_written` with its text and the line of `Program.fs` that wrote it, which the hook reads from a `StackTrace`.
FSharp.Core's `printf` writes in pieces, so the build adds an assembly whose `printf` and `printfn` write their whole text at once.

The runner's `structured-errors` branch, https://github.com/iHiD/fsharp-test-runner/pull/4, also announces `programs.structured_errors`.

- If the code doesn't build, the build sends one `@error_raised` with the kind `compile` for each error in MSBuild's output, with the line, the compiler's code as the type (such as `FS0039`), and `file`, `start_column` and `raw`.
- If the program stops with an exception that nothing catches, the runner sends `@error_raised` with the kind `runtime` and the exception's type, such as `System.ArgumentException`, then one `@error_frame_added` for each place in `Program.fs` in the stack trace.

The line and the frames cover `Program.fs` only.
