# Bash

Bash runs inside its test runner's image, `worlds/bash-test-runner`.
It runs `main.sh` and nothing more.
A function that returns a number or a string prints it, so calling it inside `$(...)` runs it in a subshell.

## Features

The runner's `features-list` branch, https://github.com/iHiD/bash-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/bash-test-runner/pull/4, sits on `features-list` and also announces `programs.structured_errors`.

- If bash stops the program with an error, the runner sends `@error_raised` after the program ends, with the kind `syntax` or `runtime`, the line, an empty type, bash's message, and `file` and `raw`.
- If the error is a command that isn't found, one `@error_frame_added` follows for each place in `main.sh` that was running.
  Bash keeps no stack for its other errors, such as an unset variable under `set -u`.
- Bash reads a program one command at a time, so the calls before a syntax error still happen.

The runner reads bash's `main.sh: line 5: ...` message from the end of the error output.
Bash gives the program a `command_not_found_handle` and an `exit` from the runner, which record the stack and the program's own exits.
An error that bash carries on after, an `exit`, and the interop layer's stop after a failed call send no error.

The runner's `executed-lines` branch, https://github.com/iHiD/bash-test-runner/pull/3, sits on `features-list` and also announces `programs.executed_lines`.

- Before each line of `main.sh` runs, the runner sends `@line_started`.
- Before the next line starts, it sends `@variable_changed` for each variable the last line changed, cut to 100 characters.
- A function's last line is sent as it returns, and the program's last line is sent when the program ends without an error.
- After 10,000 lines the runner sends `@lines_stopped`, and the program carries on without being traced.

The tracer is a `DEBUG` trap with `functrace` on, set by a file named in `BASH_ENV`, so bash still runs `main.sh` as the script.
The variables are the words in `main.sh` that name a variable, and the values a function's `local` variables go back to on return aren't sent.
A function called inside `$(...)` runs in a subshell, and its lines are sent from there.
Several commands on one line are one run of it.
A 10,000-line trace takes about 1.5 seconds.

The runner's `stdout-per-line` branch, https://github.com/iHiD/bash-test-runner/pull/5, sits on `features-list` and also announces `programs.stdout_per_line`.

- Each print reaches the engine as `@stdout_written`, with the line of `main.sh` that printed it and the text, in order with the world's calls.
- A print inside a function names the line in the function, and a print from another file names the line in `main.sh` that led there.
- The text goes to the pipe in place of the program's output.

`echo` and `printf` are builtins, so a file named in `BASH_ENV` defines functions with those names in their place, and `BASH_LINENO` gives the line.
Each function checks whether its output is still the program's output, so a print into a pipe, a file or `$(...)` runs the builtin as before.
When the output and the error output are the same file, as in a terminal, a print redirected to the error output is sent too.
The engine gives them separate pipes.
The output of other commands, such as `cat`, still goes to the program's output.
