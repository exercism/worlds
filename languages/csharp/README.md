# C#

C# runs inside its test runner's image, `worlds/csharp-test-runner`.
The runner's `bin/run-program.sh` has the `executed_lines` feature, on the `executed_lines` branch of its fork.
.NET has no hook that reports each line, so the runner rewrites the compiled program to report them.
Only `Program.cs` is traced.
The script builds a copy of the folder with `dotnet build`.
The first scenario takes about 3 seconds, and each later one a little over 1 second, because the build finds nothing to compile the second time.
The output arrives as one block, and a compile error or an exception goes to the Output panel with the line marked.

The trace has these limits:

- A method that changes a field of its own object shows no change on that line.
- A lambda counts as one more level of depth.
- Several statements on one line make one step.
- In an iterator or an async method, a change made by the last line before the method returns or pauses is dropped.
- A variable with a name that starts with `_` is left out.
