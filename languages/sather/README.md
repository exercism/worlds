# Sather

Sather runs inside its test runner's image, `worlds/sather-test-runner`, which has GNU Sather 1.2.2 and compiles the C it generates with `tcc`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/sather-test-runner.
`bin/build-program.sh` builds the folder once, in about 0.6 seconds, and leaves the program in the folder as `program`.
It compiles `interop.c` with `tcc -g`, then every `.sa` file with `sacomp -chk -debug_source -main MAIN`.
`bin/run-program.sh` runs that program for each scenario, in about 0.08 seconds.
Both times were measured with the image emulated on an ARM Mac, because the image is x86-64 only.

## What the student writes

A program is the class `MAIN` in `main.sa`, and it starts in the routine `main`.
Each of a world's functions is a routine of the world's class, which is `MAZE` or `SPACE_INVADERS`.
A program calls one with the class in front, as in `MAZE::move;`.
A class that has `include MAZE;` at its top calls it as `move;`.
A routine that gives nothing back is a statement, and one that answers is an expression, as in `if can_move then`.
A yes or no is a `BOOL`, a number is an `INT`, and a string is a `STR`.

If a class has `include MAZE;` and its own routine named `move`, its own routine silently replaces the world's.
`MAZE::move` still reaches the world's.

## How a call finds its line

Sather gives a program no way to learn the line it was called from.
With `-debug_source`, `sacomp` writes C in which each Sather statement sits on the C line with the statement's own number, and it compiles that C with `-g`.
`tcc -g` records the line of each address in the program's `.stab` section.
`interop.c` reads that section from the program's own file on the first call.
For each call it walks three frames up the stack, past `INTEROP::exec` and the library's routine, to the student's code, and looks up the line of the address it finds there.

This rests on three things that hold for the runner's image and no further:

- `tcc` keeps a frame pointer in every function and writes its debug information as stabs.
  The image's `tcc` is the snapshot of 0.9.27 that Ubuntu 24.04 ships.
- The build has no `-O`, so `sacomp` inlines nothing.
- The image is x86-64.

A statement that is written over several lines reports its first line.
A call made through a bound routine, as in `step ::= bind(MAZE::move); step.call;`, reports line 0, because `sacomp` puts the call in a C file of its own.
If the program has no `.stab` section, every call still works and reports line 0.

## The interop layer

The interop layer has two files.
`interop.sa` is the class `INTEROP`.
Its `exec(name, arguments)` returns the reply's value as a string, and its `arg` routines turn an argument into text.
`interop.c` opens the pipes, sends each call and finds its line.
Sather could open the pipes with its own `FILE` class.
The pipes are in C because the line can only be found from C, and one file then holds everything that touches the pipes.

`sacomp` accepts a `.c` file and then writes a Makefile rule that never compiles it, so the build script compiles `interop.c` itself and gives `sacomp` the object file.
`tcc` runs no code before `main`, so the interop layer opens the pipes and sends `program_started` on the first call.

`interop.c` stops the program with C's `exit`, which writes out everything the program printed.
A Sather program can't catch that, because `protect` only catches a `raise`.

## Errors

A compile error has the form `main.sa:5:12:`, and the engine marks its line.
A failed run-time check, such as an array index out of bounds, a void access or a failed `assert`, has the form `main.sa:9: Runtime error - Out of bounds`, and the engine marks that line too.
An uncaught `raise` prints `Uncaught STR exception:` and its text with no line.

A run-time error ends a Sather program with `abort`, which writes out nothing that is still in the output buffer.
On the first call `interop.c` gives the program's output a buffer of one line, so what the program printed before the error is kept.
Without `programs.stdout_per_line`, a program that prints and fails before its first call to the world loses what it printed.

## Features

The runner's `features-list` branch, https://github.com/iHiD/sather-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The three feature branches below share a patch to `sacomp` and a C tracer, which the build links into the program.
The runner's patch `worlds-lines.patch` adds the option `-worlds_trace main.sa`.
With it, `sacomp` puts a call to `worlds_line` before each statement of `main.sa`, and a call to `worlds_return` wherever one of its routines returns.
Both pass the routine's frame, which points at its arguments and named locals.
A table that `sacomp` already writes for its own debugger gives each one's name, type and line.
Only code in `main.sa` is traced, so a routine of the world's class that `include MAZE;` copies into `MAIN` isn't.

The runner's `executed-lines` branch, https://github.com/iHiD/sather-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- The program sends `@line_started` before each statement.
  Several statements on one line send the line once, and a statement after a call to a routine of `main.sa` sends it again.
- It sends `@variable_changed` for each argument or local that the line before changed, as Sather writes it, such as `5`, `"text"` or `void`.
  A list shows as `[1, 2]`, and any other object as `POINT(x=1, y=2)`.
- A routine's arguments are sent on its first line, and a local once the line that declares it has run.
  An iter's arguments are sent again each time the loop calls it.
- After 10,000 lines, it sends `@lines_stopped` and the program goes on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/sather-test-runner/pull/4, sits on `executed-lines` and adds `programs.structured_errors`.

- A failed build sends `@error_raised` for each error in `main.sa`, with the kind `compile`, or only the first syntax error with the kind `syntax`.
  Each error has its line and the columns of the word or string it points at.
- A failed check, such as an index out of bounds, sends `@error_raised` with its line and message.
  A raise that nothing catches sends the line that raised it, the exception's class, and its text if it is a `STR`.
  A crash, such as a stack overflow, sends the line that was running.
- After each run-time error, the program sends a frame for each routine of `main.sa` that was running, up to 50.

The runner's `stdout-per-line` branch, https://github.com/iHiD/sather-test-runner/pull/5, sits on `executed-lines` and adds `programs.stdout_per_line`.
Each write to stdout sends `@stdout_written` with the line the tracer is on, in place of stdout.
A print such as `#OUT + "moved " + n + "\n";` sends one event for each part.
