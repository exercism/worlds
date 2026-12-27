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
A program that crashes, for example by reading a bad address, ends with qemu's message and no line.
On an ARM Mac the image runs under Rosetta, and there `qemu-aarch64` prints that message and then waits in place of ending.
So on a Mac a crash is reported as a run that took more than 10 seconds.

## Features

The runner's `features-list` branch, https://github.com/iHiD/arm64-assembly-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.
