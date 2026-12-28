# ReasonML

ReasonML runs inside its test runner's image, `worlds/reasonml-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/reasonml-test-runner.
The runner compiles ReasonML to JavaScript with BuckleScript (`bs-platform` 9.0.2) and runs it with Node 26, as it does for the track's tests.
`bin/build-program.sh` compiles the folder once with `bsb`, in about 1.3 seconds, and leaves the JavaScript in the folder as `build/Main.bs.js`.
`bin/run-program.sh` runs it with `node` for each scenario, in about 0.5 seconds.
Both times are from an Apple Silicon Mac, where the image is emulated, and 0.4 seconds of each run is Node starting.
The image is x86-64 only, because `bs-platform` has no arm64 Linux compiler.

The folder holds `Main.re`, the world's module, `Interop.re`, `InteropHost.js`, `preprocess.js` and `bsconfig.json`, so it is a `bsb` project with no `src` folder.
A program can use the standard library, `Belt` and `Js`, and no npm package.

## What a program looks like

A program is `Main.re`, and its top-level statements run in order.
It starts with `open Maze;`, with the world's name in place of `Maze`.
Function names are in camel case, such as `turnLeft()` and `canMove()`.
A function that returns a boolean keeps its name.

A program that defines its own `move` replaces the world's from that line on, as any ReasonML definition does.

## How a call finds its line

ReasonML gives a function no way to learn the line it was called from.
The JavaScript stack doesn't have it either, because BuckleScript writes no source maps.
So the build script builds twice.
The first build is of the code as the student wrote it, so every error shows the student's own text.
Then the script runs `files/preprocess.js` over its copy of the code and builds again.
`preprocess.js` rewrites `move` on line 7 into `Interop.at(7, move)`, and `Interop.at` gives the line to the next call made by the function.

The build script gives `preprocess.js` the syntax tree of `Main.re`, as `refmt --print ast` prints it, which has the position of every name.
So a name inside a string or a comment is left alone, and `Maze.move` is rewritten as `move` is.
The syntax tree doesn't say what a name refers to.
If `Main.re` defines a name of its own that a world's function also has, as a `let`, a parameter or a pattern, `preprocess.js` leaves every use of that name alone.

The line is where the function is named, and that isn't always where it runs.
After `let go = move;` on line 2, every `go()` reports line 2.

The rewrite has three limits:

- If the rewritten copy doesn't compile, the build script builds the code as it was written again.
  `()->move` is one case, because the rewrite changes what `->` passes its value to.
- A call that wasn't rewritten reports line 0.
  That covers a call through `module M = Maze;` and every call in a program built as it was written.
- Only `Main.re` is rewritten.

## Running and stopping

Node loads `InteropHost.js` when the program first loads the world's module, so the interop layer opens the pipes and sends `program_started` before any of the student's code runs.

`Interop.exec` stops the program with Node's `process.exit`, which ReasonML code can't catch.
Everything the program printed before the stop is kept.

## Errors and output

- A type error is in BuckleScript's form, `build/Main.re:4:14-16`, and a syntax error is in OCaml's, `File "build/Main.re", line 5`.
  The engine marks the line of both, and `error_line` in `config.json` covers the second form.
- The build script leaves the compiler's warnings out, such as the one for a variable that is never used.
- If a program throws at run time, the error output is Node's stack with lines of `Main.bs.js`, the compiled JavaScript.
  On `run-program`, the engine marks no line, because nothing maps those lines back to `Main.re`.
  The `structured-errors` and `executed-lines` branches below map them together.
- `Js.log` and `print_endline` print.
  On `run-program`, the output arrives as one block at the end, and the `stdout-per-line` branch below sends each print with its line.

## The editor

The playground's editor colours `//` comments.
It colours a `/* */` comment as code.

## Features

The runner's `features-list` branch, https://github.com/iHiD/reasonml-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The three branches below sit on `features-list`, and each does its work in the runner, so the world's files are unchanged.
Each one rewrites the build's copy of `Main.re` after the first build, from the syntax tree that `refmt --print ast` prints, and keeps every line where it was.
The world's `preprocess.js` then runs on the rewritten copy.

The runner's `executed-lines` branch, https://github.com/iHiD/reasonml-test-runner/pull/3, adds `programs.executed_lines`.

- `bin/trace-lines.js` adds a tracer call before each statement and after each variable is set.
  It reads each variable's type from the first build's `lib/bs/Main.cmt` with the analysis tool of rescript-vscode 1.1.3, which the runner's Dockerfile installs, because the compiled JavaScript loses most of a value's type.
- The program sends `@line_started` before each statement, `let` that computes a value, function body, `switch` case and `if` branch, and each time a `while` checks its condition.
  A statement on the same line as the one before it doesn't send the line again.
- It sends `@variable_changed` for each `let`, parameter, `switch` or `try` case variable and `for` index, after `:=` and a field set, and after a call that returns `unit` changes a local array, `ref`, `Js.Dict` or record with a mutable field.
- Values are shown as ReasonML writes them, such as `Some([1, 2])`, `{x: 1, y: 6}`, `Rect(1, 6)`, `[|5, 2|]` or `ref(3)`, with records and variants from `Main.re`'s declarations.
  A value of a type the tracer doesn't know, such as a `Belt.Map`, is shown from its JavaScript form, and functions aren't sent.
- Top-level values run after `program_started`, so their lines are sent.
- After 10,000 lines the program sends `@lines_stopped`.
- If the traced copy doesn't compile, the program is built without the tracer calls, and the run's `@launched` leaves out `programs.executed_lines`.

The runner's `structured-errors` branch, https://github.com/iHiD/reasonml-test-runner/pull/4, adds `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` for each error in `Main.re` in the compiler's log, `lib/bs/.compiler.log`, with the line, `file`, `start_column`, `end_column` and `raw`, and `end_line` for a type error.
  An error from Reason's parser gives the kind `syntax`, and BuckleScript's `We've found a bug for you!` gives `compile`.
  The errors have no names, so the type is empty.
- If an exception reaches the top, `bin/worlds-errors.js` sends `@error_raised` with the kind `runtime` and the exception's name as the type, such as `Failure` or `Not_found`.
- With the `executed-lines` branch merged, each frame in `Main.bs.js` is mapped to the line of the nearest tracer call above it, so the error has a line and one `@error_frame_added` for each frame in `Main.re`.
  On its own, the branch sends runtime errors with no line.

The runner's `stdout-per-line` branch, https://github.com/iHiD/reasonml-test-runner/pull/5, adds `programs.stdout_per_line`.

- `bin/trace-prints.js` rewrites each print on line N as `WorldsStdout.at(N, print_endline)`, and the runner sends each print as `@stdout_written` with line N in place of the output.
  So the line is right after a call returns into it, and for a print passed as a value, as in `List.iter(print_endline, names)`.
- This covers the `print_*` functions, `Printf.printf`, `Format.printf` and `Js.log` to `Js.log4`.
  A print the rewrite didn't wrap is sent with no line, or with the tracer's line when `executed-lines` is merged too.
