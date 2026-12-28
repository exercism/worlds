# x86-64 Assembly

x86-64 Assembly runs inside its test runner's image, `worlds/x86-64-assembly-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/x86-64-assembly-test-runner.
`bin/build-program.sh` assembles every `.asm` file in the folder once with `nasm -f elf64 -g -F dwarf`, links the result with every `.c` file using `gcc -g`, in about 0.8 seconds, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario, in about 0.07 seconds.
Both times were measured on an ARM Mac, where the image is emulated.

The programs are x86-64 code, so the image is built for `linux/amd64`, and on an ARM Mac `docker build` needs `--platform linux/amd64`.

## What the student writes

On the x86-64 Assembly track a student writes a function in NASM syntax, and a C test file calls it.
A project works the same way.
The student writes a function named `solution` in `main.asm`, and `main` in `interop.c` calls it.
Whatever `solution` leaves in `eax` is ignored, so it can't become the program's exit code.

A world's library is a C file, such as `maze.c`.
NASM needs an `extern` line for each function a program calls, and the world's `maze.inc` has them, so a program starts with `%include "maze.inc"`.
Each function follows the standard calling convention, so the student calls it with `call move`.
A number or a boolean goes in and comes back in the 32-bit half of a register, such as `edi` or `eax`, and a boolean is 1 or 0.
A string is a pointer to bytes that end with a zero, and a returned string lasts until the next call.
The comments in the library say which register holds each argument and result.
None of the worlds' function names is an instruction or a reserved word in NASM, so each keeps its name.

The calling convention asks for a stack at a multiple of 16 bytes before each `call`, and `solution` starts 8 bytes out, so the starter file has `sub rsp, 8`.
Each of a world's functions lines the stack up again itself, so a program that leaves this out still works.

The build links with `-z noexecstack`, so a program needs no `.note.GNU-stack` section, which the track's exercises end with.

A program that defines its own function named `move` and includes `maze.inc` will not link, and the engine marks the line of the student's `move`, which the linker's message names.
A program that leaves the include out and defines its own local `move` calls its own function, and the world never hears of it.

## How a call finds its line

Assembly has no way to pass the caller's line to a function.
So each of a world's functions passes its return address to `exec_interop`.
On the first call, `exec_interop` starts `addr2line` and keeps it running.
For each call it sends the address of the byte before the return address, which is the last byte of the `call` instruction, and `addr2line` answers with the file and line from the program's debug information.
`addr2line` ends when the program does, because its input closes.
The image already has it, as part of binutils.

A call's line is 0 in three cases:

- The program was built with its debug information left out, or the machine has no `addr2line`.
- The call came from C code.
- The call was a jump (`jmp move` in place of `call move`), so the return address belongs to whatever called `solution`.

A call through a register (`call rax`) reports the line that has the `call`.

## Stopping the program

`exec_interop` stops the program with `_exit`, after flushing its output.
Nothing in the student's code can catch that.

An assembler error has the form `main.asm:5: error:`, so the engine marks its line.
On the `run-program` branch, a program that crashes, for example by reading a bad address, ends with the shell's message (`Segmentation fault`), exit code 139 and no line.
The `structured-errors` branch below catches the crash in the program itself and sends its line.

## Features

The runner's `features-list` branch, https://github.com/iHiD/x86-64-assembly-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/x86-64-assembly-test-runner/pull/3, announces `programs.executed_lines`.

- `bin/build-program.sh` builds the code as it is, then builds it again from a copy of `main.asm` with `__worlds_line <line>` on its own line before each instruction.
  `%line` directives keep every line at its number in `main.asm`.
  The macro steps past the red zone and calls a routine that saves every register and the flags, calls the tracer, and puts them back.
- The program sends `@line_started` before each instruction line of `main.asm`, and `@variable_changed` for each register and data label that the line changed.
- The registers shown are `rax`, `rbx`, `rcx`, `rdx`, `rsi`, `rdi`, `r8` to `r15` and the flags (`S`, `Z`, `C`, `O`). This choice is provisional, and `shown_registers` in the runner's `program-support/worlds_trace.c` is the one place to change it.
  A register that the line names by a smaller part, such as `eax` or `al`, is sent with that name and that part's value. Values are signed decimal numbers.
- After a call into C, only its result is sent: nothing for a world function that returns `void`, and `eax` for one that returns a number or a boolean.
- A data label such as `moves: dd 0` is sent by its name, and a label with several numbers as `{1, 2, 3}`.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/x86-64-assembly-test-runner/pull/4, announces `programs.structured_errors`.

- If the code doesn't build, the build sends one `@error_raised` for each error from NASM or the linker, with the line, `file` and `raw`.
  NASM's messages about how a line is written have the kind `syntax`, and the others `compile`.
- If the program crashes, the runner sends `@error_raised` with the kind `runtime` and the signal as the type, such as `SIGSEGV` or `SIGFPE` for a division by zero, then one `@error_frame_added` for each function in `main.asm` that was running.
  A crash inside the C library is sent with the line of the student's call.

The runner's `stdout-per-line` branch, https://github.com/iHiD/x86-64-assembly-test-runner/pull/5, announces `programs.stdout_per_line`.

- The build links with `--wrap` for `printf`, `puts`, `putchar` and `write`, so each of the student's calls to them is sent as `@stdout_written` with its line, in place of the output.

Only `main.asm` is traced, and only its calls to those four functions carry a line.
If the traced build fails, the runner runs the student's code as it is, and leaves `programs.executed_lines` out of `@launched`.
