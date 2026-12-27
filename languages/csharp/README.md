# C#

C# runs inside its test runner's image, `worlds/csharp-test-runner`.
The runner's scripts are on the `executed_lines` branch of https://github.com/iHiD/csharp-test-runner, and they have the `executed_lines` feature.
`bin/build-program.sh` builds the folder once with `dotnet build`, which takes about 1.5 seconds, and leaves the program in the folder's `.build` folder.
`bin/run-program.sh` runs that program for each scenario, in about 0.06 seconds.
.NET has no hook that reports each line, so the build rewrites the compiled program to report them.
Only `Program.cs` is traced.
The output arrives as one block, and a compile error or an exception goes to the Output panel with the line marked.

The trace has these limits:

- A method that changes a field of its own object shows no change on that line.
- A lambda counts as one more level of depth.
- Several statements on one line make one step.
- In an iterator or an async method, a change made by the last line before the method returns or pauses is dropped.
- A variable with a name that starts with `_` is left out.
