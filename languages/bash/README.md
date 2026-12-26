# Bash

Bash runs inside its test runner's image, `worlds/bash-test-runner`.
The runner's `bin/run-program.sh` has none of the `programs` features.
It runs `main.sh` and nothing more.
A function that returns a number or a string prints it, so calling it inside `$(...)` runs it in a subshell.
