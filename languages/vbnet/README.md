# Visual Basic

Visual Basic runs inside its test runner's image, `worlds/vbnet-test-runner`.
The runner's scripts are on https://github.com/iHiD/vbnet-test-runner, and they have the `stdout` and `executed_lines` features of the `programs` group.
`executed_lines` is on the `executed-lines` branch (https://github.com/iHiD/vbnet-test-runner/pull/3).
.NET has no hook that reports each line, so the build rewrites the compiled program to report them, with a copy of the C# runner's rewriter.
Only `Program.vb` is traced.
A line that ends a block, such as `End If`, is not a step, and `Next` shows as its `For` line again.
`bin/build-program.sh` builds the folder once with `dotnet build`, which takes about 1.5 seconds, and leaves the program in the folder's `.build` folder.
`bin/run-program.sh` runs that program for each scenario, in about 0.03 seconds.
The output arrives as one block, and a compile error or an exception goes to the Output panel with the line marked.
If the program builds, the compiler's warnings are dropped.

Visual Basic has no top-level statements, so a program is a `Module Program` with a `Sub Main()`.
Each world is a `Module`, so `Program.vb` calls `Move()` with no `Imports` line.
Names are in Pascal case, such as `TurnLeft()` and `CanMove()`, and Visual Basic ignores their case.
If a program defines its own `Move()` in `Module Program`, Visual Basic uses the program's and gives no error.

Each function takes the caller's line from `<CallerLineNumber>`.
`Interop.Exec` stops the program with `Environment.Exit`.
The student's code can't catch that, and no `Finally` block runs.

## Features

The runner's `features-list` branch, https://github.com/iHiD/vbnet-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `stdout-per-line` branch, https://github.com/iHiD/vbnet-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.
`bin/run-program.sh` names a startup hook from the runner's `stdout-per-line/` folder in `DOTNET_STARTUP_HOOKS`, and the hook replaces `Console.Out` before `Main` runs.
Each `Console.Write` or `Console.WriteLine` sends one `@stdout_written` with all its text and the line of `Program.vb` that wrote it, which the hook reads from a `StackTrace`.

The runner's `structured-errors` branch, https://github.com/iHiD/vbnet-test-runner/pull/4, also announces `programs.structured_errors`.

- If the code doesn't build, the build sends one `@error_raised` with the kind `compile` for each error in MSBuild's output, with the line, the compiler's code as the type (such as `BC30451`), and `file`, `start_column` and `raw`.
- If the program stops with an exception that nothing catches, the runner sends `@error_raised` with the kind `runtime` and the exception's type, such as `System.IndexOutOfRangeException`, then one `@error_frame_added` for each place in `Program.vb` in the stack trace.

The line and the frames cover `Program.vb` only.
