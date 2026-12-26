# Python

Python runs inside its test runner's image, `worlds/python-test-runner`.
The runner's `bin/run-program.sh` has none of the `programs` features.
It runs `main.py` and nothing more.
The interop layer stops the program with `sys.exit`, so a bare `except:` in the student's code can catch the stop.
