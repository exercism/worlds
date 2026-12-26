# C

C runs inside its test runner's image, `worlds/c-test-runner`.
The runner's `bin/run-program.sh` has none of the `programs` features.
It copies the folder to `/tmp`, builds every `.c` file there with `gcc -std=c99 -Wall -Wextra -pedantic`, and runs the program, in about 0.1 seconds for each scenario.
The compiler's warnings come back at the start of the program's error output.

C has no way to find the caller's line at run time.
So each of a world's functions is a macro in the world's header, and the macro passes `__LINE__` to `exec_interop`.
A program can call `move()`, and can't take the address of `move`.
A program that defines its own function named `move` will not compile.

`exec_interop` stops the program with `_exit`, after flushing its output, so an `atexit` handler in the student's code can't keep the program alive.
