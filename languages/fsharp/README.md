# F#

F# runs inside its test runner's image, `worlds/fsharp-test-runner`.
The runner's `bin/run-program.sh` has the `executed_lines` feature, on the `executed-lines` branch of its fork.
.NET has no hook that reports each line, so the runner rewrites the compiled program to report them.
Only `Program.fs` is traced.
The script builds the program with MSBuild on the first scenario, which takes about two seconds, and finds it up to date on the later ones.
The output arrives as one block, and a compile error or an exception goes to the Output panel with the line marked.

The trace has these limits:

- A `for i in 1 .. 3 do` loop shows each change to `i` on the last line of the loop's body.
- A function that calls itself as its last step shows as a loop at one depth.
- A closure counts as one more level of depth.
- A method that changes a field of its own object shows no change on that line.
