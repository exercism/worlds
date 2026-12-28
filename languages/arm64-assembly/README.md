# Arm64 Assembly

Arm64 Assembly runs inside its test runner's image, `worlds/arm64-assembly-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/arm64-assembly-test-runner.
`bin/build-program.sh` builds every `.s` and `.c` file in the folder once with `aarch64-linux-gnu-gcc -g -static`, in about a second, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario with `qemu-aarch64`, in about 0.25 seconds.
Both times were measured on a Mac, where the image is emulated.

The image is `linux/amd64` only, so on an ARM Mac `docker build` needs `--platform linux/amd64`.

## What the student writes

On the Arm64 Assembly track a student writes a function, and a C test file calls it.
A project works the same way.
The student writes a function named `solution` in `main.s`, and `main` in `interop.c` calls it.
Whatever `solution` leaves in `w0` is ignored, so it can't become the program's exit code.

A world's library is a C file, such as `maze.c`.
Each function follows the standard calling convention, so the student calls it with `bl move`.
A number or a boolean goes in and comes back in a `w` register, and a boolean is 1 or 0.
A string is a pointer to bytes that end with a zero, and a returned string lasts until the next call.
The comments in the library say which register holds each argument and result.

`bl` replaces the return address in `x30`.
A `solution` that calls a function has to save `x30` first and restore it before `ret`, as the starter file does.
If it doesn't, `ret` jumps back into `solution` and the program runs until the engine's time limit stops it.

A program that defines its own function named `move` will not link if the symbol is global.
If the symbol is local, `bl move` calls the student's function and the world never hears of it.

## How a call finds its line

Assembly has no way to pass the caller's line to a function.
So each of a world's functions passes its return address to `exec_interop`.
On the first call, `exec_interop` starts `aarch64-linux-gnu-addr2line` (or `addr2line`) and keeps it running.
For each call it sends the address of the `bl` instruction, and `addr2line` answers with the file and line from the program's debug information.
`addr2line` ends when the program does, because its input closes.

A call's line is 0 in three cases:

- The program was built without `-g`, or the machine has no `addr2line`.
- The call came from C code.
- The call was a jump (`b move` in place of `bl move`), so the return address belongs to whatever called `solution`.

A call made with `blr` reports the line that has the `blr`.

## Stopping the program

`exec_interop` stops the program with `_exit`, after flushing its output.
Nothing in the student's code can catch that.

An assembler error has the form `main.s:5: Error:`, so the engine marks its line.
On the `run-program` branch, a program that crashes, for example by reading a bad address, ends with qemu's message and no line.
On an ARM Mac the image runs under Rosetta, and there `qemu-aarch64` prints that message and then waits in place of ending.
So on a Mac a crash is reported as a run that took more than 10 seconds.
The `structured-errors` branch below catches the crash in the program itself, which ends the run straight away.

## Features

The runner's `features-list` branch, https://github.com/iHiD/arm64-assembly-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/arm64-assembly-test-runner/pull/3, announces `programs.executed_lines`.

- `bin/build-program.sh` builds the code as it is, then builds it again from a copy of `main.s` with `__worlds_line <line>;` in front of each instruction, on the instruction's own line.
  The macro calls a routine that saves every register and the flags, calls the tracer, and puts them back.
- The program sends `@line_started` before each instruction line of `main.s`, and `@variable_changed` for each register and data label that the line changed.
- The registers shown are `x0` to `x28` and the flags.
  This choice is provisional, and `shown_registers` in the runner's `program-support/worlds_trace.c` is the one place to change it.
  A register that the line names as `wN` is sent as `wN` with its 32-bit value.
  Values are signed decimal numbers.
- After a call into C, only its result is sent: nothing for a world function that returns `void`, and `w0` for one that returns a number or a boolean.
- A data label such as `counter: .word 0` is sent by its name, and a label with several numbers as `{1, 2, 3}`.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/arm64-assembly-test-runner/pull/4, announces `programs.structured_errors`.

- If the code doesn't build, the build sends one `@error_raised` with the kind `compile` for each error from the assembler or the linker, with the line, `file` and `raw`.
- If the program crashes, the runner sends `@error_raised` with the kind `runtime` and the signal as the type, such as `SIGSEGV`, then one `@error_frame_added` for each function in `main.s` that was running.
  A crash inside the C library is sent with the line of the student's call.

The runner's `stdout-per-line` branch, https://github.com/iHiD/arm64-assembly-test-runner/pull/5, announces `programs.stdout_per_line`.

- The build links with `--wrap` for `printf`, `puts`, `putchar` and `write`, so each of the student's calls to them is sent as `@stdout_written` with its line, in place of the output.

Only `main.s` is traced, and only its calls to those four functions carry a line.
If the traced build fails, the runner runs the student's code as it is, and leaves `programs.executed_lines` out of `@launched`.
