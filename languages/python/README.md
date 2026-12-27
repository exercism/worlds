# Python

Python runs inside its test runner's image, `worlds/python-test-runner`.
The runner's features are under "Features" below.
The interop layer stops the program with `sys.exit`, so a bare `except:` in the student's code can catch the stop.

## Features

The runner's `features-list` branch, https://github.com/iHiD/python-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/python-test-runner/pull/3, announces `programs.stdout` and `programs.structured_errors`.

- If the code has a syntax error, the runner sends `@error_raised` with the kind `syntax`, the line, and `file` and `raw`.
- If the program stops with an error that nothing catches, the runner sends `@error_raised` with the kind `runtime`, then one `@error_frame_added` for each place in `main.py` that was running.
- The type is the exception's class, and a syntax error, or an exception raised by a line of `main.py` itself, also has `start_column`, `end_line` and `end_column`.

The line and the frames cover `main.py` only.
The interop layer's stop with `sys.exit` sends no error.
