# GDScript

GDScript runs inside its test runner's image, `worlds/gdscript-test-runner`, which has the Godot 4.7.2 editor binary.
The image is built for x86-64 only, so on an Apple silicon Mac it runs emulated.
The runner's script is on the `run-program` branch of https://github.com/iHiD/gdscript-test-runner.
`bin/run-program.sh` runs `godot --headless -s main.gd` in the folder.
Nothing is built, so the runner has no `bin/build-program.sh`.
A scenario takes 1.3 to 1.7 seconds emulated, and nearly all of it is Godot starting.
It hasn't been timed on a real x86-64 machine.

The engine writes `project.godot` into the folder with the other files.
With a project file there, Godot skips loading its editor's settings and theme, and starts in 1.3 seconds emulated.
Without it Godot takes 3 seconds.

## What a program looks like

A program is `main.gd`.
It starts with `extends "maze.gd"`, with the world's file name in place of `maze`, and it has a function named `run`.
GDScript has no functions outside a class, so the world's functions are methods that the program inherits, and a call is the name alone, such as `turn_left()`.
The world's script extends `interop.gd`, which extends `SceneTree`, so `main.gd` is a script that Godot can start with `-s`.
`interop.gd` calls `run()` from its `_initialize()` and then quits.

A program that defines its own `move()` replaces the world's function without an error.
If its arguments or return type differ from the world's, Godot reports a parse error on that line.
A program that defines its own `_initialize()` replaces the interop layer's, so `run()` is never called and the program runs until the engine's 10 seconds are up.
A world function with the name of a `SceneTree` method, such as `quit`, would need another name.
None has one today.

## Pipes

Godot's `FileAccess` refuses to open a named pipe.
So `interop.gd` starts one `/bin/sh` with `OS.execute_with_pipe`, and that shell runs two `cat`s.
One passes everything Godot writes to the pipe in `INTEROP_CALLS`, and the other passes every reply from the pipe in `INTEROP_REPLIES` back to Godot.
Events need no reply, so they go out in the same stream as the calls and stay in order.
`interop.gd` keeps events until the next call, and then writes them all at once.
When Godot ends, the first `cat` reads the end of its input, and the shell stops the second one.

## How a call finds its line

`exec_interop` reads `get_stack()` and takes the nearest frame in `main.gd`.
The student's code has to stay in that file for its lines to be reported.
Godot fills `get_stack()` in an editor or debug binary, which is what the image has.
A release binary returns an empty stack unless the project turns on `debug/settings/gdscript/always_track_call_stacks`, and every call would report line 0.

## Stopping

GDScript has no call that ends a program at once.
`quit()` only takes effect once the current function has returned, and GDScript has no exceptions.
So the interop layer writes the exit code to the file named in `EXIT_CODE_FILE`, which the runner's script sets, and kills its own process with `OS.kill`.
The runner's script then exits with that code: 0 after `done` and 1 after an error.
The student's code has no way to catch that.
`project.godot` turns on `flush_stdout_on_print`, so everything the program printed has left the process before it is killed.

## Errors

A syntax error, or a call to a function that doesn't exist, is a parse error.
Godot prints it with `res://main.gd:7`, runs nothing and exits with code 1, and the engine marks the line.
For a bracket that is never closed, Godot names the line where it gave up, which can be the line after.

At run time, Godot on its own ends only the function the error happened in, and carries on with the caller.
The interop layer adds a `Logger` that stops the program with exit code 1 at the first script error, after Godot has printed it.
The message has the same `res://main.gd:7` form, so the engine marks the line.
A student's `push_error()`, and an error reported from inside one of Godot's built-in methods, are printed and the program carries on.

The playground's editor colours `func`, `if`, `while` and the other words in `config.json` as keywords, and the Tab key types a tab.

## Features

The runner's `features-list` branch, https://github.com/iHiD/gdscript-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

The three features below sit on `features-list`.
The world's `interop.gd` does the work at run time, and each runner branch turns on its own feature by listing it in `WORLDS_FEATURES`.

The runner's `executed-lines` branch, https://github.com/iHiD/gdscript-test-runner/pull/3, adds `programs.executed_lines`.

- `bin/build-program.sh` writes a copy of `main.gd` into `.worlds-traced` with `bin/trace.gd`, a rewriter written in GDScript, so the image needs nothing new.
  It puts a call to `interop.gd`'s tracer in front of each statement, on the statement's own line, so every line keeps its number.
- The program sends `@line_started` before each statement in a function of `main.gd`.
  `elif` and `while` take the call in their condition, so a loop sends its line each time it checks it, and a `for` loop sends its line again at the start of each pass.
- Each call passes the variables in scope: the function's parameters and locals, and the script's `var` members.
  The tracer sends `@variable_changed` for each one that changed since the last line of the same function, so changes made through calls, such as `names.append("c")`, are caught.
  A function sends its parameters on its first line, and the first blank line after a function sends the changes of its last line.
- Values are shown as `print` shows them, and a string in quotes.
- A line that runs again with nothing sent in between, such as `while i < 3: i += 1`, sends its line once.
- Statements in inner classes and lambdas aren't traced.
- If the copy fails to load, the program runs untraced, and `@launched` leaves the feature out.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/gdscript-test-runner/pull/4, adds `programs.structured_errors`.

- `bin/build-program.sh` loads a copy of `main.gd` with `bin/check.gd`, and sends one `@error_raised` for each error, with its line and `file`.
  Godot gives no error names or columns.
- Godot calls every error a "Parse Error".
  The copy has one more function that can never be analysed, and Godot only analyses a script that parses, so that function's error tells a `compile` error from a `syntax` error.
- A script error at run time is a `runtime` error with Godot's message, and one `@error_frame_added` for each frame in `main.gd`.

The runner's `stdout-per-line` branch, https://github.com/iHiD/gdscript-test-runner/pull/5, adds `programs.stdout_per_line`.

- The `Logger` in `interop.gd` receives every print, and sends `@stdout_written` with the line in `main.gd` that printed it, from `Engine.capture_script_backtraces()`.
  A print inside a function has the function's own line.
- The print still reaches stdout, and `printerr` stays on stderr.

With all three, the build starts Godot twice and takes about 3.2 seconds in the image emulated on a Mac, inside the engine's 10 seconds.
