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
  The engine marks no line, because nothing maps those lines back to `Main.re`.
- `Js.log` and `print_endline` print, and the output arrives as one block at the end.

## The editor

The playground's editor colours `//` comments.
It colours a `/* */` comment as code.

## Features

The runner's `features-list` branch, https://github.com/iHiD/reasonml-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.
