# RISC-V Assembly

RISC-V Assembly runs inside its test runner's image, `worlds/risc-v-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/risc-v-test-runner.
`bin/build-program.sh` builds every `.S` and `.c` file in the folder once with `zig cc -target riscv32-linux-musl -g -static`, in about 0.3 seconds, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario with `qemu-riscv32`, in about 0.04 seconds.

The image builds for ARM and for x86-64, so it runs on an ARM Mac with no emulation of the container.

## What the student writes

On the RISC-V Assembly track a student writes a function, and a C test file calls it.
A project works the same way.
The student writes a function named `solution` in `main.S`, and `main` in `interop.c` calls it.
Whatever `solution` leaves in `a0` is ignored, so it can't become the program's exit code.
The program is 32-bit RISC-V, as the track's exercises are.

A world's library is a C file, such as `maze.c`.
Each function follows the standard calling convention, so the student calls it with `call move`.
A number or a boolean goes in and comes back in an `a` register, and a boolean is 1 or 0.
A string is a pointer to bytes that end with a zero, and a returned string lasts until the next call.
The comments in the library say which register holds each argument and result.

`move` is also an instruction in this assembler, another spelling of `mv`.
The world's function keeps the name `move`, because `call move` and `la t0, move` read it as a symbol, and `move a0, a1` is still the instruction.

`call` replaces the return address in `ra`.
A `solution` that calls a function has to save `ra` first and restore it before `ret`, as the starter file does.
If it doesn't, `ret` jumps back into `solution` and the program runs until the engine's time limit stops it.

A program that defines its own function named `move` will not link if the symbol is global.
If the symbol is local, `call move` calls the student's function and the world never hears of it.

## How a call finds its line

Assembly has no way to pass the caller's line to a function.
So each of a world's functions passes its return address to `exec_interop`.
The assembler writes the line of every instruction into the program's `.debug_line` section, in the DWARF format.
On the first call, `exec_interop` reads that section from the program's own file and keeps a table of addresses and lines.
For each call it looks up the address of the instruction before the return address.
The image has no `addr2line`, so `interop.c` reads the format itself, in DWARF versions 2 to 5.

A call's line is 0 in three cases:

- The program was built with its debug information left out or removed.
- The call came from C code.
- The call was a jump (`tail move` or `j move` in place of `call move`), so the return address belongs to whatever called `solution`.

A call made with `jalr` reports the line that has the `jalr`, and a call inside a macro reports the line that uses the macro.

## Stopping the program

`exec_interop` stops the program with `_exit`, after flushing its output.
Nothing in the student's code can catch that.

An assembler error has the form `main.S:5:9: error:`, so the engine marks its line.
A program that crashes, for example by reading a bad address, ends with no message and no line.

## Features

The runner's `features-list` branch, https://github.com/iHiD/risc-v-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
