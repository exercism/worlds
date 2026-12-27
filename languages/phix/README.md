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
The engine looks for the line in stderr, so the interop layer registers a `crash_routine` that copies the line that names it from `ex.err` to stderr.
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
