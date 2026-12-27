# Tcl

Tcl runs inside its test runner's image, `worlds/tcl-test-runner`.
The runner's `bin/run-program.sh` is on the `run-program` branch of https://github.com/iHiD/tcl-test-runner (https://github.com/iHiD/tcl-test-runner/pull/1).
It runs `tclsh main.tcl` and nothing more.
The image has Tcl 9.1 and Tcllib 2.0.
Nothing is built, so the runner has no `bin/build-program.sh`, and a scenario takes about 0.01 seconds.

A world's functions are global procs with the world's own names, such as `turn_left`, and the student's file loads them with `source maze.tcl`.
A function that says yes or no returns `1` or `0`, so a condition is written `if {[can_move]} {`.
A program that defines its own `proc move` replaces the world's function without an error.

The interop layer finds the caller's line with `info frame`, by looking for the nearest frame in `main.tcl`, so the student's code has to stay in that file for its lines to be reported.
Tcl keeps no frame for a proc that ends with `tailcall`.
So a call written as `tailcall move` inside a student's proc is reported on the line that called that proc.
A call inside a script held in a variable and run with `eval` is reported on the line of the `eval`.

The interop layer stops the program with `::exit`, which `catch` and `try` can't catch.
A program that renames or redefines `exit` changes what the stop does, and the program then carries on after a failed call.

The engine marks an error on the line Tcl prints as `(file "main.tcl" line 5)`, through `error_line` in `config.json`.
Tcl gives a line inside a proc relative to the proc, so the engine marks an error inside a proc on the top-level line that called the proc.
A missing brace is marked on the line where the unfinished command starts.
Tcl has no compile step, so a syntax error appears only when its command runs, and the calls before it still happen.

## Features

The runner's `features-list` branch, https://github.com/iHiD/tcl-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/tcl-test-runner/pull/5, sits on `features-list` and also announces `programs.structured_errors`.

- If Tcl's parser fails, as on a missing close-brace, the runner sends `@error_raised` with the kind `syntax`, the line where the unfinished command starts, and `file` and `raw`.
- If the program stops with any other error, the runner sends `@error_raised` with the kind `runtime`, then one `@error_frame_added` for each place in `main.tcl` that was running.
- The type is the error's `-errorcode`, such as `ARITH DIVZERO`, and it is empty for `NONE`.

The line inside a proc is the line in `main.tcl`: the runner records where each proc is defined, with an execution trace on `proc`, and adds the line Tcl gives inside the proc's body.
The line and the frames cover `main.tcl` only.
The interop layer's stop with `::exit` sends no error.

The runner's `executed-lines` branch, https://github.com/iHiD/tcl-test-runner/pull/3, sits on `features-list` and also announces `programs.executed_lines`.

- Before each line of `main.tcl` runs, the runner sends `@line_started`.
- Before the next line starts, it sends `@variable_changed` for each variable the last line changed, cut to 100 characters.
- A function's last line is sent as it returns, and the program's last line is sent when the program ends without an error.
- After 10,000 lines the runner sends `@lines_stopped`, and the program carries on without being traced.

The tracer is an execution trace on `source` with `enterstep` and `leavestep`, so it sees every command, inside procs too, and `info frame` gives each command's line.
Several commands on one line, such as `set two [double 1]`, are one run of the line.
A proc's parameters are sent with the changes from its first line.
If the program stops with an error, the runner prints the same stack as `tclsh main.tcl`.
A 10,000-line trace takes about 0.6 seconds.

The runner's `stdout-per-line` branch, https://github.com/iHiD/tcl-test-runner/pull/4, sits on `features-list` and also announces `programs.stdout_per_line`.

- Each print reaches the engine as `@stdout_written`, with the line of `main.tcl` that printed it and the text, in order with the world's calls.
- A print inside a function names the line in the function, and a print from another file names the line in `main.tcl` that led there.
- The text goes to the pipe in place of the program's output.

The runner puts its own `puts` in place before it sources `main.tcl`, for `chan puts` too, and `info frame` gives the line.
A subprocess's output, such as from `exec ... >@ stdout`, still goes to the program's output.
