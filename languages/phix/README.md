# Phix

Phix runs inside its test runner's image, `worlds/phix-test-runner`, which has Phix 1.0.5.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/phix-test-runner.
`bin/build-program.sh` compiles `main.exw` to an executable named `main` with `p -c -norun -nopause main.exw`, once.
`bin/run-program.sh` runs `./main` and nothing more.
In the image, emulated on an Apple Silicon Mac, the build takes about 0.6 seconds and a scenario about 0.07 seconds.

A program is `main.exw`, and it starts with `include maze.e`, with the world's name in place of `maze`.
A world's functions keep their own names, such as `turn_left()`.
A function that says yes or no returns `true` or `false`.
If a program defines its own `move`, Phix uses the program's routine and gives no error, so the world never hears of the call.

## How a call finds its line

Phix has no function that returns the call stack, so the interop layer reads it with a few lines of inline assembly (`#ilASM`).
Each frame holds the address it was called from and a link to its caller's frame.
The layer walks up the frames, and for each one it throws and catches an exception that carries the frame's address and routine number.
Phix fills in the file and the line of that address, as it does for any exception.
The layer takes the nearest frame in `main.exw`, so the student's code has to stay in that file for its lines to be reported.

- The frame offsets are the ones used by `throw()` in Phix 1.0.5's `builtins/VM/pDiagN.e`, and nothing in the manual promises them.
- A call in a statement that covers several lines is reported on the line the call is written on.
- A call through `routine_id` or `call_proc` is reported on its own line.
- A call from a routine compiled under `without debug` is reported on the line that called that routine.

## Running and stopping

The interop layer sends `program_started` when `interop.e` is included, before the first line of `main.exw` runs.
It stops the program with `abort`.
Inside a `try` block, Phix turns `abort` into an exception that the program could catch.
So the layer clears its own frame's exception handler first, as `die()` in `pDiagN.e` does, and a student's `try` can't catch the stop.

The layer opens both pipes in binary mode, because Phix's text mode writes a carriage return before each new line, on Linux too.

## Errors

The compiler prints its errors and warnings to stdout, and the build script sends them to stderr.
A compile error has the form `main.exw:6` on a line of its own, followed by the source line and the message, and the engine marks that line.
Phix names the line where it gave up, which can be the line after the mistake.
The compiler ends its messages with `Press Enter, or d for diagnostics...`, and `-nopause` stops it waiting for the key.

After a run-time error Phix prints the error to stdout and writes `ex.err` to the program's folder.
The interop layer registers a `crash_routine` that reads `ex.err`.
It copies the line that names `main.exw` to stderr, where the engine looks for it.
It also sends `@error_raised` with the kind `runtime`, the line in `main.exw` and the message, then one `@error_frame_added` for each routine that was running, innermost first.
Phix closes every file before it calls a crash routine, so the routine opens the calls pipe again.
With a crash routine registered, Phix also skips its `Press Enter...` prompt.
If the program can't write `ex.err`, the error has no line.

## Building the image

The runner's Dockerfile downloads Phix from `phix.x10.mx`, and that site's certificate expired on 29 November 2026, so the image can't be built from a checkout today.
The image used here starts from the deployed test runner image and adds the scripts, with a Dockerfile of three lines: `FROM <the deployed Phix test runner image>`, `COPY bin/build-program.sh bin/run-program.sh bin/run-program-tests.sh bin/` and `COPY program-tests program-tests`.
The image is `linux/amd64` only.

On an Apple Silicon Mac, Docker runs the image through Rosetta, and there `p main.exw` (Phix interpreting a program) ends with a segmentation fault.
A compiled program runs.
So the runner's own golden tests, which interpret each solution, don't run on such a Mac, and the two scripts have not been run on an x86-64 machine.

## Features

The runner's `features-list` branch, https://github.com/iHiD/phix-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The three feature branches below need a rebuilt `p`, so the image patches the Phix source in the zip with `program/phix-1.0.5a-worlds.patch` and rebuilds `p` with `p -c p`.
Phix's debugger, `builtins/VM/pTrace.e`, is part of `p`, and only an interpreted program reaches it, so `bin/run-program.sh` runs `p -batch main.exw` in place of the compiled `main`.
The patched `p` exits with the code an interpreted program passes to `abort()`, which Phix 1.0.5 drops.
Under emulation on an Apple Silicon Mac the interpreter crashes, because neither Rosetta nor QEMU's user mode honours `MAP_32BIT`, so the branches were checked under `qemu-x86_64` with a `p` that adds an address hint for those allocations.

The runner's `executed-lines` branch, https://github.com/iHiD/phix-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- With `WORLDS_TRACE` set, the patched compiler puts a trace call at the start of every line of `main.exw`, and none in the world's files or `interop.e`.
- The patched debugger sends `@line_started` for each line, and `@variable_changed` for each variable of the running routine, or of `main.exw` at file level, that the previous line changed.
  It keeps each frame's last line, so `total = walk(2)` names the caller's line after `walk`'s lines.
- A routine's parameters are sent on the line that declares it.
  An `end for` line reports the `for` line, and every other `end` line is skipped.
- A file-level variable that is set without any code, such as `integer steps = 0`, isn't reported.
- After 10,000 lines the debugger sends `@lines_stopped` and turns tracing off.

The runner's `structured-errors` branch, https://github.com/iHiD/phix-test-runner/pull/4, sits on `features-list` and adds `programs.structured_errors`.

- If the build fails, `program/compile-error.awk` sends `@error_raised` with the line, the message, the file, the column and the error as printed.
  The kind is `syntax` for messages such as `illegal use of reserved word`, and `compile` for others such as `undefined identifier foo`.
- Runtime errors come from the interop layer's crash routine, described above.
  The type is empty, because Phix gives errors no class.

The runner's `stdout-per-line` branch, https://github.com/iHiD/phix-test-runner/pull/5, sits on `executed-lines` and adds `programs.stdout_per_line`.

- Before each write to stdout, the patched `::puts1` sends `@stdout_written` with the text and the line of `main.exw` that is printing it, found from the frames that are running.
- The text still goes to stdout, and the engine removes the parts that an event already covers.
