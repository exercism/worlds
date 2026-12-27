# C#

C# runs inside its test runner's image, `worlds/csharp-test-runner`.
The runner's scripts are on the `executed_lines` branch of https://github.com/iHiD/csharp-test-runner, and they have the `executed_lines` feature.
`bin/build-program.sh` builds the folder once with `dotnet build`, which takes about 1.5 seconds, and leaves the program in the folder's `.build` folder.
`bin/run-program.sh` runs that program for each scenario, in about 0.06 seconds.
.NET has no hook that reports each line, so the build rewrites the compiled program to report them.
Only `Program.cs` is traced.
The output arrives as one block, and a compile error or an exception goes to the Output panel with the line marked.

A program calls a world's functions through the world's class, as in `Maze.Move()`.
So a function of the student's own called `Move` is a different function, and `Maze.Move()` still moves the character.
A class of the student's own called `Maze` doesn't compile, because the name is taken.

The runner sends `@line_started` for each line, and one `@variable_changed` for each variable, with the line that changed it.
A method's parameters arrive as changes on the method's first line.

The trace has these limits:

- A method that changes a field of its own object shows no change on that line.
- A variable that a lambda shares with the method around it is reported twice when the lambda changes it: on the lambda's line, and on the line that called the lambda.
- Several statements on one line make one `@line_started`.
- In an iterator or an async method, a change made by the last line before the method returns or pauses is dropped.
- A variable with a name that starts with `_` is left out.

## Features

The runner's `features-list` branch, https://github.com/iHiD/csharp-test-runner/pull/3, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `stdout-per-line` branch, https://github.com/iHiD/csharp-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.
`bin/run-program.sh` names a startup hook from the runner's `stdout-per-line/` folder in `DOTNET_STARTUP_HOOKS`, and the hook replaces `Console.Out` before `Main` runs.
Each `Console.Write` or `Console.WriteLine` sends one `@stdout_written` with all its text and the line of `Program.cs` that wrote it, which the hook reads from a `StackTrace`.

The runner's `structured-errors` branch, https://github.com/iHiD/csharp-test-runner/pull/4, also announces `programs.structured_errors`.

- If the code doesn't build, the build sends one `@error_raised` with the kind `compile` for each error in MSBuild's output, with the line, the compiler's code as the type (such as `CS0103`), and `file`, `start_column` and `raw`.
- If the program stops with an exception that nothing catches, the runner sends `@error_raised` with the kind `runtime` and the exception's type, such as `System.IndexOutOfRangeException`, then one `@error_frame_added` for each place in `Program.cs` in the stack trace.

The line and the frames cover `Program.cs` only.
