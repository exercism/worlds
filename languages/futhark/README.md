# Futhark

Futhark runs inside its test runner's image, `worlds/futhark-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/futhark-test-runner.
`bin/build-program.sh` builds the folder once, in about 2.6 seconds, and leaves the program in the folder as `build/program`.
`bin/run-program.sh` runs that program for each scenario, in about 0.02 seconds.
The image is amd64 only, so both times are from an emulated run on an Apple Silicon Mac.
The compiler's warnings come back at the start of each scenario's error output.

A program can import the packages that the test runner's image holds in `lib`, which today is `github.com/diku-dk/sorts`.

## What a program looks like

Futhark is a pure language with no input or output.
A Futhark function can't do anything to the world outside it, so calling `move` can't move the character.
Futhark also has no type like Haskell's `IO` that a library could use, and no way to keep a function in a data structure, so a program can't describe its calls as a value the way an Elm program does.

So a program gets the world as a value.
Each of a world's functions takes the world and gives back the world as it is after the call:

```futhark
move : *world -> *world
can_move : *world -> (*world, bool)
```

A program starts with `import "maze"`, with the world's name in place of `maze`.
Its entry point is `main`, which takes the first world and gives back the last one.
Function names are the world's own, and a function that returns a boolean keeps its name.
A function with arguments takes them before the world, as in `fire 3 w`.

```futhark
import "maze"

def walk (steps: i64) (w: *world) : *world =
  loop w for _step < steps do move w

entry main (w: *world) : *world =
  let w = walk 2 w
  let w = turn_left w
  in move w
```

A program that asks the world a question gets the next world and the answer together:

```futhark
let (w, free) = can_move w
let w = if free then move w else turn_left w
```

Futhark has no recursion, so a program that runs until the world stops it is a `loop w while true do ...`.

The `*` on `*world` is Futhark's uniqueness type.
It says that a function uses up the world it is given.
The compiler refuses a program that uses a world from before a call, with the error "Using variable "w", but this was consumed", so a program can't make two different calls from the same moment.
Clean and Mercury do input and output the same way.

This costs the student three things:

- Every function that acts in the world takes `w` and gives it back, and its type says `(w: *world) : *world`.
  A helper that takes a plain `world` and calls `move` on it doesn't compile.
- A world's functions can't be given to `|>`, `iterate`, `foldl` or any other function that takes a function, because those don't accept a function that uses up its argument.
  The program calls them directly, as in `move w` and `turn_left (move w)`, and repeats them with `loop`.
- A student has to know `loop` and `let` patterns before they can solve a project with a question in it.

## How a call reaches the engine

Futhark can't open a file or call C, so no Futhark code can reach the pipes.
The test runner compiles `main.fut` to a C library, as `futhark test` does, and `files/interop.c` is the C program around it.
`interop.c` opens the pipes, sends `program_started` and calls the program's entry point.

Every call a program makes goes through `interop.exec` in `files/interop.fut`, and that calls a function named `interop_call`, which is marked `#[noinline]` and has a body that is never used.
After Futhark has generated the C, the build runs `files/host.sh` over it.
The script finds `interop_call` in the generated C and replaces its body with a call to the C function of the same name in `interop.c`, which writes the call to the pipe and reads the reply.
It finds each parameter by its name, because Futhark chooses the order of the parameters and adds a number to each name.

This rests on the form of the C that Futhark 1.0.1 generates, which Futhark doesn't promise to keep.
If a later version changes it, `host.sh` stops the build with a message that names the parameter it couldn't find.

Futhark's compiler treats every function as pure.
It may drop a call if nothing uses its result, and run two calls with the same arguments once.
Neither happens to a program that passes the world along, because every call takes the world from the call before it, and the program's result is the last world.
Inside `interop.fut` the world is the number of calls made so far, so no two calls have the same arguments.
One way round this exists: `copy w` gives a second world that the compiler lets the program use.
A call on a copy is dropped if its result is never used, and otherwise reaches the engine as an ordinary call.

`interop_call` stops the program with C's `exit`, which Futhark code can't catch.

## How a call finds its line

Futhark gives a function no way to learn the line it was called from.
So each of a world's functions has a twin that takes the line, such as `move_at : i64 -> *world -> *world`.
The build script first checks the code as the student wrote it, so every error and warning shows the student's own text.
Then it runs `files/preprocess.sh` over its copy of the code.
The script rewrites `move` on line 7 into `(move_at 7)`.

The script also rewrites `m.move` after `module m = import "maze"`.
It leaves a name alone if the file gives that name a meaning of its own with `def`, `entry` or `let`, because that name is the student's.

It reads the code as text and not as Futhark, which has two costs:

- A function's parameter or a record's field named `move` is rewritten too, and the build fails with an error that shows the rewritten text.
- The plain `move` still exists, and reports line 0.
  A student who builds the folder by hand, without the script, gets that one.

The script also adds an entry point named `interop_run` after the last line of the copy of `main.fut`.
The C host can't make a world, so it calls `interop_run`, which makes the first world and gives it to `main`.
If `main` doesn't have the type `*world -> *world`, the error names one of those added lines and not a line of the student's code.

## Values

A number is an `i64`, a boolean is a `bool` and a string is a `[]u8`.
A function that returns a string gives back the world and the string.

## Printing and errors

Futhark has no way to print.
`#[trace] e` writes the value of `e` to the error output when it runs, and it works here.
With line tracing, the relay passes the student's own traces through to the error output.

A compile error has the form `Error at main.fut:7:3-9`, and the engine marks its line.
A warning has the form `Warning at main.fut:7:3-9` and comes first in the output, so `error_line` in `config.json` reads only errors and backtraces.
An error at run time, such as an index outside an array, prints a backtrace with `main.fut:7:3-9` in it, and the engine marks the line of the first frame that is in `main.fut`.
The columns in a backtrace are those of the rewritten copy, so they can be a few characters out.

## Features

The runner's `features-list` branch, https://github.com/iHiD/futhark-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/futhark-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- The program runs in Futhark's interpreter, `futhark run`, because Futhark's compiler may drop, merge and move the lines it traces.
  The interpreter runs every expression in the order it is written.
- The interpreter can't call C, so `host.sh` and `interop.c` aren't used.
  The build runs `files/interpret.sh` after `preprocess.sh`, and it replaces the copy of `interop.fut` with a version for the interpreter.
  That version traces each call with `#[trace]`, which the interpreter prints to its error output, and reads the reply with `io.loadbytes` from a named pipe.
  The runner's relay reads the error output, passes the calls to the engine and writes each reply to its pipe.
  The world is a record with one field, `worlds_world`, so the relay can leave it out of the variables.
- The build adds a trace to the start of each line of the copy of `main.fut`, as a `let` that binds nothing, so every line stays where it was.
  Each line sends `@line_started` as it starts.
  A value that a `let` names is sent as `@variable_changed` with that `let`'s line, at the next `let` or `in` at its depth.
  A function's parameters are sent with its first line, and a loop's variables are sent at the start of each turn, with the loop's line.
- The build reads the code as lines and tokens and not as Futhark, so it relies on the code being laid out as Futhark code usually is.
  If the traced copy doesn't compile, the build compiles the program as before, and the run sends no lines.
- Values show as the interpreter prints them, with no types, so a string shows as its bytes, such as `[104, 105]`.
  A `let` with its `in` on the same line, and a name that starts with `_`, aren't sent.
- After 10,000 lines the relay sends `@lines_stopped` and the program carries on.
  The interpreter is slower than compiled code: 100,000 turns of a loop take about 10 seconds in the image on an Apple Silicon Mac, under emulation.

The runner's `structured-errors` branch, https://github.com/iHiD/futhark-test-runner/pull/4, sits on `features-list` and adds `programs.structured_errors`.

- An error from `futhark check` is sent as `@error_raised` with its line, its columns, its message, and the text Futhark prints as `raw`.
  The kind is `syntax` if `futhark fmt` can't parse the code, and `compile` if it can.
- A runtime error, such as an index out of bounds, is sent as `@error_raised` of the kind `runtime` after the program stops, with the line of the innermost frame in `main.fut`.
  Then one `@error_frame_added` follows for each frame in `main.fut`, innermost first.
  Futhark's frames have no function names, and their columns are those of the build's copy of the code, so neither is sent.
  The compiler inlines functions, so a compiled program's backtrace can leave out a frame.

Futhark has no way to print, so the runner has no `programs.stdout_per_line`.
