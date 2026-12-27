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
So `interop.gd` starts one `/bin/sh` with `OS.execute_with_pipe`, and that shell passes lines on.
It sends each line it reads from Godot to the pipe in `INTEROP_CALLS`, reads one reply from the pipe in `INTEROP_REPLIES`, and sends it back.
When Godot ends, the shell reads the end of its input and ends too.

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
