# ReScript

ReScript runs inside its test runner's image, `worlds/rescript-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/rescript-test-runner.
The runner compiles ReScript 12 to JavaScript and runs it with Node 24, as it does for the track's tests.
`bin/build-program.sh` compiles the folder once with `rescript build`, in about 0.5 seconds, and leaves the JavaScript in the folder as `build/Main.res.js`.
`bin/run-program.sh` runs it with `node` for each scenario, in about 0.05 seconds.
Both times are from an Apple Silicon Mac, where the image runs natively.

The folder holds `Main.res`, the world's module, `Interop.res`, `InteropHost.js`, `preprocess.js` and `rescript.json`, so it is a ReScript project with no `src` folder and no `package.json`.
A program can use ReScript's standard library, and no npm package.

## What a program looks like

A program is `Main.res`, and its top-level statements run in order.
It starts with `open Maze`, with the world's name in place of `Maze`.
Function names are in camel case, such as `turnLeft()` and `canMove()`.
A function that returns a boolean keeps its name.

A program that defines its own `move` replaces the world's from that line on, as any ReScript definition does.

## How a call finds its line

ReScript gives a function no way to learn the line it was called from.
The JavaScript stack doesn't have it either, because the compiler writes no source maps.
So the build script builds three times.
The first build is of the code as the student wrote it, so every error shows the student's own text.
Then the script runs `files/preprocess.js` on its copy of the code and builds again.

`preprocess.js` asks the compiler where `Main.res` uses each of the world's functions.
It writes an interface file that marks every one of them as deprecated, and builds.
The compiler then warns about each use and gives its line and columns.
`preprocess.js` removes the interface file, replaces `move` on line 7 with `InteropLines.l7_Maze_move`, and writes `InteropLines.res`, where that name is `Interop.at(7, Maze.move)`.
`Interop.at` gives the line to the next call made by the function.

The compiler knows what each name refers to, so the rewrite follows the language's own rules.
A use through `module M = Maze` is rewritten, and so is `()->move`.
A `move` defined by the student, a name in a string and a name in a comment are left alone.

The line is where the function is named, and that isn't always where it runs.
After `let go = move` on line 2, every `go()` reports line 2.

The rewrite has four limits:

- If the rewritten copy doesn't compile, the build script builds the code as it was written again, and every call reports line 0.
  `f(~move)` is one case, because the rewrite puts a module's name after the `~`.
- The ReScript build tool crashes when it prints a warning for a line that has some characters outside ASCII, such as two Japanese characters.
  If a world function is used on such a line, the program is built as it was written, and every call reports line 0.
- `preprocess.js` reads each function's types from the generated library with a regular expression, so it depends on the shape `Library.res.tmpl` writes.
- Only `Main.res` is rewritten.

## Running and stopping

Node loads `InteropHost.js` when the program first loads the world's module, so the interop layer opens the pipes and sends `program_started` before any of the student's code runs.

`Interop.exec` stops the program with Node's `process.exit`, which ReScript code can't catch.
Everything the program printed before the stop is kept.

## Errors and output

- A compile error is in the form `Main.res:4:14-16`, and the engine marks its line.
- The build script leaves the compiler's warnings out, such as the one for a variable that is never used.
- If a program throws at run time, the error output is Node's stack with lines of `Main.res.js`, the compiled JavaScript.
  Without `programs.structured_errors`, the engine marks no line, because nothing maps those lines back to `Main.res`.
- `Console.log` prints.
  Without `programs.stdout_per_line`, the output arrives as one block at the end.

## The editor

The playground's editor colours `//` comments.
It colours a `/* */` comment as code.

## Features

The runner's `features-list` branch, https://github.com/iHiD/rescript-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/rescript-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- After the first build, `bin/trace-lines.js` adds tracer calls to the copy of `Main.res`, before `preprocess.js` runs.
  It finds each statement with the compiler's typed tree, `bsc -bs-loc -dtypedtree`, which gives the place of every expression and what every name refers to.
- The calls go on the lines they report, so every world call and error keeps its line.
  ReScript uses braces, so text added inside a line can't move a statement into another block.
- The program sends `@line_started` as each statement starts, and each time an `if` or `while` condition runs.
- It sends `@variable_changed` for each parameter, `for` variable, name bound in a `switch` or `catch` case and `let` value, and after `x := e` and `r.field = e`, with the value as ReScript writes it, such as `Rect(1, 6)`, `{x: 1, y: 6}`, `list{1, 2}` or `ref(3)`.
  Some values have the same JavaScript form, so `Some(3)` shows as `3` and a tuple as an array.
  Functions aren't sent.
- A function that calls itself as its last expression still compiles to a loop, so deep tail recursion is safe.
- After 10,000 lines the program sends `@lines_stopped`.
- If the traced copy doesn't compile, the program is built without the tracer calls, and the run's `@launched` leaves out `programs.executed_lines`.

The runner's `stdout-per-line` branch, https://github.com/iHiD/rescript-test-runner/pull/4, sits on `features-list` and adds `programs.stdout_per_line`.

- `bin/trace-prints.js` uses the same typed tree to replace each `Console.log`, `Console.info`, `Console.debug` and `Js.log` in the copy of `Main.res` with a function that knows its line.
  The compiler has resolved each name, so a function of the student's own called `log` is left alone.
- The runner sends each print as `@stdout_written` in place of the output, with the line where the print is named.
  So the line is right after a call returns into it, and for a print passed as a value, as in `xs->Array.forEach(Console.log)`.

The runner's `structured-errors` branch, https://github.com/iHiD/rescript-test-runner/pull/5, sits on `features-list` and adds `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` for each error in the compiler's log, `lib/bs/.compiler.log`, with the line, `file`, `start_column`, `end_line`, `end_column` and `raw`.
  `Syntax error!` gives the kind `syntax`, and only the first is sent.
  `We've found a bug for you!` gives `compile`.
  The type is empty, because ReScript's errors have no names.
- If the program throws, the runner sends `@error_raised` with the kind `runtime` and the exception's name as the type, such as `TooFar`, then one `@error_frame_added` for each frame of `Main.res`, innermost first.
- With the line tracer's calls in the build, the nearest call before each frame gives its exact line.
  Without them, each frame has the line that defines its function, and the top level has no line.
