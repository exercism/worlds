# Uiua

Uiua runs inside its test runner's image, `worlds/uiua-test-runner`, which has Uiua 0.19.0.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/uiua-test-runner.
`bin/build-program.sh` compiles `main.ua` once with `uiua build`, in about 0.1 seconds, and leaves `.build/main.uasm` in the folder.
`bin/run-program.sh` runs that file for each scenario with `uiua run`, in about 0.045 seconds, nearly all of which is Uiua starting.
Running the built file takes the same time as running the source, so the build's use is that compile errors are found once, before any scenario runs.

## What a program looks like

A program is `main.ua`, and its lines run from the top.
It starts with an import that names the functions it uses, such as `~ "maze.ua" ~ Move TurnLeft`, with the world's file in place of `maze.ua`.
The starter file's import names all of the world's functions.
A program can also write `Maze ~ "maze.ua"` and call `Maze~Move`.
Function names are in Uiua's own style, such as `TurnLeft` and `CanMove`.
A function that says yes or no returns 1 or 0, so `⨬(TurnRight|Move) CanMove` and `⍢(Shoot|IsAlienAbove)` work.
An argument is taken from the stack, as with any Uiua function.

Uiua is written with glyphs, and the compiler also takes each glyph's name, so `repeat Move 3` is the same program as `⍥Move 3`.
The runner never formats the file, so the names a student typed stay as they typed them.
The playground's editor has no Uiua font, so the browser draws each glyph from a fallback font: the glyph is the right one, and some, such as `⨬` and `⍢`, are smaller than in Uiua's own editor.
The editor has no way to type a glyph except by pasting it, so a student types the names.

Uiua works out a binding with no arguments and at least one result when it reads the binding, once.
So `Free ← CanMove` asks the world once and `Free` is then a number, and `Free ← (CanMove)` is a function that asks each time.
`Step ← Move` returns nothing, so it is a function.

Values left on the stack at the end of the program are printed to stderr, so they reach the Output panel as error output.
`&p` prints to stdout.

If a program binds its own `Move`, Uiua uses that one and the world's is silently replaced.

## How a call finds its line

Uiua gives a function no way to learn the line it was called from.
A caught error carries only the place of the primitive that failed, and the trace of an uncaught error is printed and can't be read by the program.
So each of a world's functions has a twin that takes the line, such as `MoveAt`.
The build script first compiles the code as the student wrote it, so a compile error shows the student's own text.
Then it runs `files/preprocess.awk` over `main.ua`, which rewrites `Move` on line 7 into `(MoveAt 7)`, and compiles the result in `.build` under the name `main.ua`.
Every line keeps its number, so a run-time error names the student's line.

`preprocess.awk` reads the names of the twins from the files that `main.ua` imports.
It adds each twin to the import line, so `~ "maze.ua" ~ Move` becomes `~ "maze.ua" ~ Move MoveAt`.
It rewrites `Maze~Move` into `(Maze~MoveAt 7)`.
It leaves comments, strings and characters alone.
A binding that is one name and nothing else, such as `Free ← CanMove`, becomes `Free ← CanMoveAt 3` with no brackets, because brackets would turn the value into a function.

It reads the code as text and not as Uiua, which has these costs:

- A call reports the line the name is written on. After `Walk ← ⍥Move` on line 3, every `Walk 2` reports line 3.
- A run-time error on a line with a call shows the rewritten text, such as `(MoveAt 7)`, and its column is counted in that text.
- If the rewritten file doesn't compile, the build keeps the program as the student wrote it, and every call reports line 0.
  A name from another module that matches a world's function, such as `Other~Move`, causes this.
- If `main.ua` binds a name that a world's function has, at the top level or in a module, no use of that name is rewritten.
- Only `main.ua` is rewritten, so a call from another file that the student imports reports line 0.
- The plain `Move` still exists, and reports line 0.
  A student who runs `uiua run main.ua` by hand gets that one.

## Running and stopping

`interop.ua` opens the two pipes when it is first imported, with `&fc` for the calls and `&fo` for the replies, and sends `program_started`.
The interop function is `Interop~Exec`.
It takes the function's name, the line and a list of boxed strings, writes the call with `&w` and reads the reply with `&ru`.
It stops the program with `&exit`, which ends the process at once.
A `⍣` (try) around a call can't catch it.

Uiua makes a `uiua-modules` folder in the folder it runs in.

## Errors

A compile error has the form `Error: … at main.ua:7:3`, followed by the line and a mark under the place.
A run-time error has the same form, with a line such as `in Walk at main.ua:9:1` for each function it was inside.
`error_line` in `config.json` tells the engine to take the first line of `main.ua` after `Error:`.
It skips a warning from the build, which comes first in the output and names its own line.
A misspelt name is a compile error, so no scenario runs.

## Features

The runner's `features-list` branch, https://github.com/iHiD/uiua-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The three feature branches below share one program, `worlds-uiua`, in the runner's `host/` folder.
It is built on the `uiua` 0.19.0 crate, and the scripts use it in place of `uiua build` and `uiua run`.
Before it runs a program, it adds Rust functions to the compiled tree, which leave the stack as it was.
It reads the compiled tree, whose nodes change between versions of Uiua.

The runner's `executed-lines` branch, https://github.com/iHiD/uiua-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- The program sends `@line_started` before the first node of each line of `main.ua`, in every function and every modifier's body.
  A loop's body sends its line on each pass.
  A line that would send its number twice with nothing in between, such as a loop on one line with no world call, sends it once.
- It sends `@variable_changed` for each top-level binding of `main.ua` that holds a value, with the value as `&s` shows it.
  Uiua works out a binding such as `Steps ← 2` while it compiles, and the host sends it with its line before the first node of a later line.
  Values on the stack aren't sent.
- Code with no side effects, such as `⍥(+1) 5 0`, is worked out while Uiua compiles, so its line sends nothing.
- After 10,000 lines, it sends `@lines_stopped` and the program goes on with no line events.

The runner's `structured-errors` branch, https://github.com/iHiD/uiua-test-runner/pull/4, sits on `executed-lines` and adds `programs.structured_errors`.

- A failed build sends `@error_raised` with the kind `syntax` for its first parse error, or `compile` for each other error, in the order of their lines.
  A syntax error's type is the parse error's kind, such as `Expected`.
- A run-time error sends `@error_raised` with the kind `runtime`, then a frame for each function it was inside, innermost first.
  An error from `⍤` has the type `assert`, and other run-time errors have no type.
- Each error has `file`, `start_column`, `end_line` and `end_column`.

The runner's `stdout-per-line` branch, https://github.com/iHiD/uiua-test-runner/pull/5, sits on `executed-lines` and adds `programs.stdout_per_line`.
Each `&p`, `&pf` and `&s` sends `@stdout_written` with the line it is written on, then prints as before.
A print in another file is sent with no line, and text written with `&w` or `?` has no event.
