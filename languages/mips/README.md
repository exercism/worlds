# MIPS Assembly

MIPS Assembly runs inside its test runner's image, `worlds/mips-test-runner`, which has the MARS 4.5 simulator on a JVM.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/mips-test-runner.
`bin/build-program.sh` checks once that the program assembles, and writes the line of each instruction to `lines.mips`, in about 0.2 seconds.
`bin/run-program.sh` runs the program for each scenario, in about 0.2 seconds.
MARS has no way to save an assembled program, so each run assembles the files again.

## What the student writes

On the MIPS Assembly track a student writes a function, and a test file calls it.
A project works the same way.
The student writes a function named `solution` in `main.mips`, and `main` in `interop.mips` calls it.

MARS has no linker and no C, so the interop layer and each world's library are MIPS assembly too.
A world's library is a file such as `maze.mips`.
The student calls a function with `jal turn_left`.
An argument goes in `$a0` to `$a3`, and a result comes back in `$v0`.
A boolean is 1 or 0.
A string is the address of bytes that end with a zero byte, and a returned string lasts until the next call.
A function has at most four arguments.
The comments in the library say which register holds each argument.

`move` is an instruction in MARS, and MARS doesn't let a file share a label with that name.
So the maze's function is `move_`, and the shared instructions still say `move`.
The library's template adds the `_` to any function named after a common instruction.

`jal` replaces the return address in `$ra`.
A `solution` that calls a function has to save `$ra` first and restore it before `jr $ra`, as the starter file does.
If it doesn't, `jr $ra` jumps back into `solution`, and the program can run until the engine's time limit stops it.

A `solution` with no `jr $ra` at its end runs on into the next file.
The interop layer and each library start with two instructions that end the program there, with exit code 0.

A label is local to its file unless `.globl` names it.
If `main.mips` has its own label named `turn_left`, `jal turn_left` calls the student's code and the world never hears of it.
A program must not declare a global `main`, because the interop layer has it.

## How a call finds its line

Assembly has no way to pass the caller's line to a function, and a MARS program can't read its own symbols.
So the build script asks MARS for a listing of the assembled program, and writes `lines.mips` from it.
That file is a table with the global label `text_lines`: a count, then the source line of each instruction, in the order of their addresses.
`main.mips` is the first file given to MARS, so the student's instructions come first in the table.
They end where `interop.mips` or the library starts, whichever MARS was given first.

Each of a world's functions passes its return address to `interop_begin`.
The `jal` is the instruction before that address, and the table gives its line.

A call's line is 0 in two cases:

- The call was a jump (`j turn_left` in place of `jal turn_left`) from `solution` itself, so the return address belongs to the interop layer.
  A jump from a function that `solution` called reports the line of the `jal` that called that function.
- The program uses a memory configuration other than MARS's default, where the code starts at `0x00400000`.

A call made with `jalr` reports the line that has the `jalr`.
A call from a second file that the student adds reports line 0, or its line in that file if MARS was given the file before `interop.mips`.

## Passing the pipes' paths

A MARS program can't read the environment.
`bin/run-program.sh` passes the two paths as the program's arguments, and `main` in `interop.mips` opens them with MARS's file syscalls.

## Stopping the program

The interop layer stops the program with MARS's `exit2` syscall (17), which sets the exit code.
Nothing in the student's code can catch that.

MARS prints an error as `Error in main.mips line 5 column 9:` for the assembler and `Error in main.mips line 5: Runtime exception` for a run, so `error_line` in `config.json` gives the engine that form.
The scripts send MARS's own messages to error output.
MARS ends every run with an empty line there, and `bin/run-program.sh` leaves that line out, so a run with no error has no error output.

## Features

The runner's `features-list` branch, https://github.com/iHiD/mips-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/mips-test-runner/pull/3, announces `programs.executed_lines`.

- `bin/run-program.sh` runs the program through `WorldsRun`, a small Java class that drives MARS as a library.
  MARS tells it about every instruction it fetches and every store, so the student's code runs as it is, with no rewrite.
- The program sends `@line_started` before each line of `main.mips` runs, and `@variable_changed` for each register and data label that the line changed.
- The registers shown are `$v0`, `$v1`, `$a0` to `$a3`, `$t0` to `$t9`, `$s0` to `$s7`, `hi` and `lo`.
  This choice is provisional, and `SHOWN_REGISTERS` in the runner's `program-support/WorldsLines.java` is the one place to change it.
  Values are signed decimal numbers.
- After a world call, no register is sent, because the call's own event holds its result.
- A store into one of the student's data labels is sent by the label's name, such as `counter`, or with an offset, such as `array+8`.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/mips-test-runner/pull/4, announces `programs.structured_errors`.
It sits on `executed-lines`.

- If the code doesn't assemble, the build sends one `@error_raised` for each error, with the line, `file`, `start_column` and `raw`.
  An undefined or duplicate label has the kind `compile`, and every other assembler error has the kind `syntax`.
- If the program stops with a runtime error, the runner sends `@error_raised` with the kind `runtime` and MARS's cause as the type, such as `AddressErrorLoad` or `DivideByZero`.
  Then it sends one `@error_frame_added` for each of the student's functions that was running.
  An error inside the interop layer or a library is sent with the line of the student's call.

The runner's `stdout-per-line` branch, https://github.com/iHiD/mips-test-runner/pull/5, announces `programs.stdout_per_line`.
It sits on `executed-lines`.

- Every print syscall, and syscall 15 to file descriptor 1, is sent as `@stdout_written` with the line of the instruction that printed it, in place of the output.
  What a world call prints is sent with no line.

Only `main.mips` is traced.
