# Bash

Bash runs inside its test runner's image, `worlds/bash-test-runner`.
It runs `main.sh` and nothing more.
A function that returns a number or a string prints it, so calling it inside `$(...)` runs it in a subshell.

## Features

The runner's `features-list` branch, https://github.com/iHiD/bash-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
