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

The runner's `executed-lines` branch, https://github.com/iHiD/abap-test-runner/pull/3, announces `programs.executed_lines`.

- `bin/build-program.sh` transpiles the code with a copy of the transpiler that puts a call before each statement of `zcl_main.clas.abap`, on the statement's own line.
- The program sends `@line_started` before each line, and `@variable_changed` for each variable whose value changed since the method's last line.
  So a change by `APPEND` or through a field symbol is sent too.
- A method's parameters are sent on its first line, with the class's attributes the first time they are seen.
  An `IF`, `ELSEIF`, `WHEN` or `WHILE` line is sent each time its condition is tested, and a `DO` or `LOOP` line before the loop and on each pass after the first.
- Several statements on one line are one run of the line.
- Values are text: a number as `3`, a string or character field as `"abc"`, a table as `["a", "b"]`, a structure as `{name: "Bob"}` and an object as `<zcl_robot>`.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/abap-test-runner/pull/4, announces `programs.structured_errors`.

- If the code doesn't build, the build sends one `@error_raised` for each error abaplint reports, with the kind `syntax` for a parser error and `compile` for the rest, abaplint's rule as the type (such as `check_syntax`), the line, and `file`, `start_column`, `end_line`, `end_column` and `raw`.
- If the transpiler can't turn a statement into JavaScript, the error has the kind `compile` and the transpiler's message, with the line if exactly one line of `zcl_main.clas.abap` holds the statement.
- If an exception stops the program, the runner sends `@error_raised` with the kind `runtime`, the exception's class (such as `cx_sy_zerodivide`) and its text, then one `@error_frame_added` for each place in `zcl_main.clas.abap` that was running.

The runner's `stdout-per-line` branch, https://github.com/iHiD/abap-test-runner/pull/5, announces `programs.stdout_per_line`.

- `WRITE` and `out->write( )` send each print as `@stdout_written` with the line of `zcl_main.clas.abap` that printed it, found from the JavaScript stack.
- `WRITE /` sends its new line as a print of its own.
- Every print still reaches stdout, and the engine cuts the sent text out of it.
