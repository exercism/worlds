# Visual Basic

Visual Basic runs inside its test runner's image, `worlds/vbnet-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/vbnet-test-runner, and they have none of the `programs` features.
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
