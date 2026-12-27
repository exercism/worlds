# Bash

Bash runs inside its test runner's image, `worlds/bash-test-runner`.
It runs `main.sh` and nothing more.
A function that returns a number or a string prints it, so calling it inside `$(...)` runs it in a subshell.

## Features

The runner's `features-list` branch, https://github.com/iHiD/bash-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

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
