# Fortran

Fortran runs inside its test runner's image, `worlds/fortran-test-runner`, which has GFortran 15.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/fortran-test-runner.
`bin/build-program.sh` builds the folder once, in about 0.13 seconds, and leaves the program in the folder as `program`.
It compiles `interop.c` with `gcc -g`, then the other `.f90` files in the order of their names and `main.f90` last, with the track's options: `gfortran -g -std=f2008 -W -Wall -Wextra -pedantic -fbacktrace`.
`bin/run-program.sh` runs that program for each scenario, in about 0.01 seconds.
The compiler's warnings come back at the start of each scenario's error output.

## What the student writes

A program is `main.f90`, in free form, and it starts with `use maze` or `use space_invaders`.
Each of a world's functions is a procedure of that module.
One that gives nothing back is a subroutine, as in `call move()`.
One that answers is a function, as in `if (can_move()) then`.
A yes or no is a `logical`, a number is an `integer`, and a string is a `character` value.
Fortran ignores case, so `CALL MOVE()` works too.

A program that defines its own procedure named `move` will not compile, and the error is marked on the line that defines it.
A program can pass `move` to another procedure as an argument.
The call then reports the line that calls the argument.

## How a call finds its line

Fortran gives a program no way to learn the line it was called from.
The program is built with `-g`, so the address of each call can be turned into a line.
`interop.c` walks the stack to the student's call, and asks `addr2line`, which is in the image, for the line at that address.
One `addr2line` starts with the program and answers every call, and it ends when the program does.
A call that is written over several lines reports its last line.

`interop.c` counts four frames to reach the student's code: itself, `exec_interop`, the library's procedure and the caller.
That holds for a build with no optimisation, as the runner's is.
With `-O2` the compiler could inline the library's procedure, and the line would be wrong or 0.
If `addr2line` is missing, every call still works and reports line 0.

## The interop layer

The interop layer has two files.
`interop.f90` is the module `interop`, and its `exec_interop(name, arguments)` returns the reply's value as a string.
`interop.c` opens the pipes, sends `program_started` before the Fortran program starts, sends each call and finds its line.
It is in C because Fortran has no way to run code before the program starts, and no way to read the stack.

`interop.c` stops the program with C's `exit`, which closes the program's Fortran units, so everything it printed is written out.
Fortran has no way for a program to catch that.

## Errors

A compile error has the form `main.f90:5:12:`, and the engine marks its line.
A run-time error that GFortran detects, such as allocating an array twice, has the form `At line 9 of file main.f90`.
`error_line` in `config.json` reads that form first, so a compiler warning earlier in the output doesn't take the mark.
The runner's options check no array bounds, so a subscript out of range is not an error and reads or writes other memory.
A crash such as a segmentation fault prints a backtrace with `main.f90:9` in it, and the engine marks that line if no warning comes before it.

## Features

The runner's `features-list` branch, https://github.com/iHiD/fortran-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/fortran-test-runner/pull/3, announces `programs.executed_lines`.

- `bin/build-program.sh` builds the code as it is, then builds it again from a copy of `main.f90` that tree-sitter has rewritten, with each call on the line of its statement, joined with `;`.
- The program sends `@line_started` before each line of `main.f90`, and `@variable_changed` after a line assigns or reads a variable or passes it to a subroutine, if its value changed.
- A procedure's arguments are sent on the line that names it.
  A counted `do` line is sent each time the loop goes round, and a `do while` or `else if` line each time it checks its condition.
- Values are text: a number, `.true.` or `.false.`, a string as `"bob"`, and a one-dimensional array as `[1, 2, 3]`.
  Derived types are left out.
- Nothing is traced inside a `pure` or `elemental` procedure, a `do concurrent`, a `forall` or a `where`.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.
- If the copy doesn't build, the runner runs the student's code as it is, and leaves the feature out of `@launched`.

The runner's `structured-errors` branch, https://github.com/iHiD/fortran-test-runner/pull/4, announces `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` for each error, from the SARIF that gfortran writes, with the line, `file`, `start_column`, `end_line`, `end_column` and `raw`.
  An error is of the kind `syntax` if its message starts with words such as `Syntax error`, and `compile` otherwise.
- If gfortran's runtime stops the program, the runner sends `@error_raised` with the kind `runtime` and the type `Fortran runtime error`, `ERROR STOP` or the signal, then one `@error_frame_added` for each place in `main.f90` in the backtrace.

The runner's `stdout-per-line` branch, https://github.com/iHiD/fortran-test-runner/pull/5, announces `programs.stdout_per_line`.

- gfortran passes each `print` and `write` statement's file and line to libgfortran's `_gfortran_st_write`.
  The runner links in its own `_gfortran_st_write` and `_gfortran_st_write_done`, which call libgfortran's and then send what the statement printed as `@stdout_written` with its line.
- The text reaches stdout too, and the engine removes the copies.
  A print from the world's library is sent with no line.
