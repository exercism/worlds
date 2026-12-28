# AWK

AWK runs inside its test runner's image, `worlds/awk-test-runner`, which has GNU Awk (gawk) 5.3.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/awk-test-runner.
`bin/build-program.sh` checks once that `main.awk` parses, and writes the file to run to `.build/main.awk`, in about 0.02 seconds.
`bin/run-program.sh` runs that file for each scenario, in about 0.01 seconds.

A program is `main.awk`.
It starts with `@include "maze"`, with the world's name in place of `maze`, and its code goes in a `BEGIN` rule.
`@include` and the interop layer's `@namespace` are gawk's own, so the program doesn't run in another AWK.
A world's functions keep their own names, such as `turn_left()`.
A function that says yes or no returns 1 or 0.
If a program defines its own `move`, the build stops with the error "function name `move' previously defined", on that line.

## How a call finds its line

AWK gives a function no way to learn the line it was called from, and gawk has no call stack that a program can read.
So each of a world's functions has a twin that takes the line, such as `move_at(line)`.
The build script first parses the code as the student wrote it, so a syntax error shows the student's own text.
Then it runs `files/preprocess.awk` over `main.awk`, which rewrites `move()` on line 7 into `move_at(7)`.
Every line keeps its number, and gawk still calls the file `main.awk`, so an error at run time names the student's line.

`preprocess.awk` reads the names of the twins from the files that `main.awk` includes.
It leaves comments, strings and regexes alone.
It reads the code as text and not as AWK, which has these costs:

- It tells a regex from a division by what comes before the `/`.
  If it gets that wrong, the build script finds that the rewritten file doesn't parse and runs the student's own file, and every call reports line 0.
- A call written across two lines with a backslash after the `(` has the same result.
- An indirect call, as in `step = "move"; @step()`, reports line 0.
- Only `main.awk` is rewritten, so a call from another file that the student includes reports line 0.
- The plain `move()` still exists, and reports line 0.
  A student who runs `gawk -f main.awk` by hand gets that one.

## Running and stopping

The interop layer sends `program_started` from its own `BEGIN` rule, which runs before the student's because the `@include` comes first.
It sets `RS` to a new line while it reads a reply and puts the program's value back afterwards.
Its own names are in the `interop` namespace, so a program's variables can't replace them.

`interop::exec` stops the program with `exit`.
AWK runs a program's `END` rules after an `exit`, and nothing in gawk stops that.
So an `END` rule still runs after the stop, and a call to a world's function from it ends the program at once with the same exit code.

A program with a rule that isn't `BEGIN` or `END` reads its input, and the engine gives it none.

A syntax error has the form `gawk: main.awk:7:`, and the engine marks its line.
A run-time error has the form `gawk: main.awk:7: fatal:`, and the engine marks that line too.
A call to a function that is never defined is found when the program reaches it, and not by the build.

## Features

The runner's `features-list` branch, https://github.com/iHiD/awk-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The three feature branches below need gawk built from source with the runner's tracer in `gawk/`, so the image builds gawk 5.3.2 in a first Docker stage and replaces Ubuntu's binary.
The tracer registers on gawk's internal hook that runs before each instruction, and is active only when `WORLDS_FD` is set, so the exercise tests run gawk as before.
Only code in `main.awk` is traced.

The runner's `executed-lines` branch, https://github.com/iHiD/awk-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- The program sends `@line_started` before each line, and again each time a loop on one line goes round.
- It sends `@variable_changed` for each global, parameter, local or array element that a line changed, before the next line starts.
  A function's parameters are sent with its first line.
- Array elements are named `parts[1]` or `count["apple"]`.
  A string is shown in quotes, and a number as awk turns it into a string, through `CONVFMT`.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/awk-test-runner/pull/4, sits on `executed-lines` and adds `programs.structured_errors`.

- A syntax error found by the build is sent with the kind `syntax`, its line, `file`, `start_column` and `raw`.
  gawk names the next line when parsing stops at the end of a line, so the error takes the line of the code that gawk shows.
- Anything else the build finds, such as a function defined twice, is a `compile` error.
- A fatal error while the program runs is a `runtime` error, with one `@error_frame_added` for each call in `main.awk`, the innermost first, and the rule (`BEGIN`) last.
- A program stopped for running too long sends a `timeout` error with the line it was on.
- gawk's errors have no type, so the type is empty.

The runner's `stdout-per-line` branch, https://github.com/iHiD/awk-test-runner/pull/5, sits on `executed-lines` and adds `programs.stdout_per_line`.

- The program's stdout goes to a temporary file, and the runner sends what it holds as `@stdout_written` before each new line, call and return, with the line that was running.
- This catches every write, including the output of commands run by `system()`.
- Output from `print | "cmd"` can arrive after its line has finished, and is sent with the line running then, or with no line at the end.
