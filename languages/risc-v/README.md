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
On the `run-program` branch, a program that crashes, for example by reading a bad address, ends with no message and no line.
The `structured-errors` branch below catches the crash in the program itself and sends its line.

## Features

The runner's `features-list` branch, https://github.com/iHiD/risc-v-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/risc-v-test-runner/pull/3, announces `programs.executed_lines`.

- `bin/build-program.sh` builds the code as it is, then builds it again from a copy of `main.S` with `__worlds_line <line>;` in front of each instruction, on the instruction's own line.
  The copy is built with `-include`, which brings in the macro without changing the student's line 1.
  The macro calls a routine that saves every integer and floating-point register, calls the tracer, and puts them back.
- The program sends `@line_started` before each instruction line of `main.S`, and `@variable_changed` for each register and data label that the line changed.
- The registers shown are `t0` to `t6`, `s0` to `s11` and `a0` to `a7`, by their ABI names, as the Arm64 Assembly runner shows the same kinds of register.
  This choice is provisional, and `shown_registers` in the runner's `program-support/worlds_trace.c` is the one place to change it.
  Values are signed decimal numbers.
- After a call into C, only its result is sent: nothing for a world function that returns `void`, and `a0` for anything else.
- A data label such as `counter: .word 0` is sent by its name, and a label with several numbers as `{1, 2, 3}`.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/risc-v-test-runner/pull/4, announces `programs.structured_errors`.

- If the code doesn't build, the build sends one `@error_raised` with the kind `compile` for each error from the assembler or the linker, with the line, `file`, `raw` and, for an assembler error, `start_column`.
  The column is moved back to the student's own text, because the C preprocessor squeezes the spaces in each line first.
- If the program crashes, the runner sends `@error_raised` with the kind `runtime` and the signal as the type, such as `SIGSEGV`, then one `@error_frame_added` for each function in `main.S` that was running.
  A crash inside the C library is sent with the line of the student's call.

The runner's `stdout-per-line` branch, https://github.com/iHiD/risc-v-test-runner/pull/5, announces `programs.stdout_per_line`.

- `zig cc` has no `--wrap` linker option, so the build passes `-include` with a header that renames `printf`, `puts`, `putchar` and `write` in the student's assembly.
  Each of the student's calls to them is sent as `@stdout_written` with its line, in place of the output.

Only `main.S` is traced, and only its calls to those four functions carry a line.
If the traced build fails, the runner runs the student's code as it is, and leaves `programs.executed_lines` out of `@launched`.
