# Euphoria

Euphoria runs inside its test runner's image, `worlds/euphoria-test-runner`, which has OpenEuphoria 4.1.0.
The runner's script is on the `run-program` branch of https://github.com/iHiD/euphoria-test-runner.
`bin/run-program.sh` runs `eui -batch main.ex` and nothing more.
The runner has no build script, because `eui` is an interpreter and nothing is built.
A scenario takes about 0.24 seconds in the image, which is built for x86-64 and emulated on an Apple Silicon Mac.
About 0.15 seconds of that is `eui` reading the standard library files that the interop layer includes.

A program is `main.ex`, and it starts with `include maze.e`, with the world's name in place of `maze`.
A world's functions keep their own names, such as `turn_left()`.
A function that says yes or no returns 1 or 0.
If a program defines its own `move`, Euphoria uses the program's routine and gives no error, so the world never hears of the call.

## How a call finds its line

The interop layer reads the call stack with `call_stack()` from `euphoria/debug/debug.e`, and takes the nearest frame in `main.ex`.
So the student's code has to stay in that file for its lines to be reported.

A frame holds the line that runs after its call returns, and not the line of the call.
After a call to a procedure, that is the line of the next statement.
So every function of a world is a Euphoria `function`, and one that has nothing to say returns 0.
Euphoria lets a program call a function as a statement and drop the result, so a student still writes `move()`.
The statement that called a function still has the result to deal with, so the frame holds the line of the call.
This depends on how OpenEuphoria 4.1.0 compiles a call, and nothing in its manual promises it.

- A call in a statement that covers several lines is reported on the statement's first line.
- A call made through `call_func` with a `routine_id` was not tried.

## Running and stopping

The interop layer sends `program_started` when `interop.e` is included, before the first line of `main.ex` runs.
It stops the program with `abort`.
Euphoria has no exceptions, so a program can't catch the stop.

A syntax error has the form `main.ex:6` on a line of its own, followed by the message, and the engine marks that line.
Euphoria names the line where it gave up, which can be the line after the mistake.
A run-time error has the same form, and the engine marks its line.
After a run-time error `eui` also writes `ex.err` to the program's folder.

## Building the image on an Apple Silicon Mac

The runner's Dockerfile unpacks OpenEuphoria with `tar` in `ubuntu:26.04`, and that step fails under emulation with "Cannot open: Function not implemented".
The image used here was built from a local Dockerfile that unpacks the same release in `ubuntu:24.04` and copies it into the same base image.
The runner's own Dockerfile is unchanged, and it has not been built with the script on an x86-64 machine.

## Features

The runner's `features-list` branch, https://github.com/iHiD/euphoria-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.
