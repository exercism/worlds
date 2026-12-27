# ABAP

ABAP runs inside its test runner's image, `worlds/abap-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/abap-test-runner.
Exercism's ABAP track has no ABAP system.
Its runner checks the code with abaplint, turns it into JavaScript with the open-abap transpiler, and runs that with Node.
`bin/build-program.sh` does the check and the transpiling once, in about 1.5 seconds, and leaves the JavaScript in the folder's `build` folder.
`bin/run-program.sh` runs it with Node for each scenario, in about 0.1 seconds.

A program is the class `zcl_main` in `zcl_main.clas.abap`.
It implements `if_oo_adt_classrun`, and the runner calls its `main` method.
A world is a class with static methods, such as `zcl_maze=>move( )` and `zcl_space_invaders=>shoot( )`.
A function that returns a boolean keeps its name and returns `abap_true` or `abap_false`.
`out->write( )` and `WRITE` both print.

ABAP as the runner runs it has no statement that opens a file.
The transpiler passes a `WRITE '@KERNEL ...'.` line through as JavaScript, which is how open-abap's own classes reach Node.
`zcl_interop` opens the pipes and reads and writes them that way, with Node's `fs` module.
The transpiler runs a class's `class_constructor` when the program loads, so `program_started` is sent before `main` starts.

`zcl_interop=>exec` reads the caller's line from the JavaScript stack.
The frame names a line of the JavaScript, and the transpiler's source map for that file gives the ABAP line.
It looks up the line only, because the columns in the source maps don't match the JavaScript.
A statement that covers several lines reports one of them, which isn't always the first.
The build runs `abaplint --fix` on a copy of the code, as a test run does.
If a fix adds or removes a line, the calls after it report the copy's line numbers.
None of the programs tried so far were changed by it.

`zcl_interop=>exec` stops the program with Node's `process.exit`, which ABAP code can't catch.

Things a student would trip over:

- The runner has only part of the ABAP dictionary, so a type such as `int4_table` doesn't exist. `string_table` does, and a program can declare its own table types.
- There is no database, so `SELECT` fails when the program runs.
- A compile error is in abaplint's form, `zcl_main.clas.abap[8, 10] - ...`, and the engine marks its line.
- If a program crashes, the error output is the JavaScript stack, with `zcl_main.clas.abap:11` in place of the JavaScript file and line, and the engine marks that line. An uncaught ABAP exception shows its class, such as `cx_sy_zerodivide`, and no message.

## Features

The runner's `features-list` branch, https://github.com/iHiD/abap-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.
