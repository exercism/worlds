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

The runner's `executed-lines` branch, https://github.com/iHiD/python-test-runner/pull/4, sits on `features-list` and also announces `programs.executed_lines`.

- Before each line of `main.py` runs, the runner sends `@line_started`.
- Before the next line starts, it sends `@variable_changed` for each variable the last line changed, cut to 100 characters.
- A function's last line is sent as it returns, and the program's last line is sent when the program ends without an error.
- After 10,000 lines the runner sends `@lines_stopped`, and the program carries on without being traced.

Python runs `main.py` itself, with a `sys.settrace` tracer started by a `sitecustomize.py` on `PYTHONPATH`, so the error output is unchanged.
A value is shown as `repr` shows it, and imported modules, functions and classes are left out.
A function's parameters are sent on its `def` line.
A loop written on one line, and a generator expression, count as one run of their line.
A 10,000-line trace takes about 0.1 seconds.

The runner's `stdout-per-line` branch, https://github.com/iHiD/python-test-runner/pull/5, sits on `features-list` and also announces `programs.stdout_per_line`.

- Each print reaches the engine as `@stdout_written`, with the line of `main.py` that printed it and the text, in order with the world's calls.
- A print inside a function names the line in the function, and a print from another file names the line in `main.py` that led there.
- The text goes to the pipe in place of the program's output.

A `sitecustomize.py` on `PYTHONPATH` puts the runner's own object in place of `sys.stdout`, and its own `print`, so a `print` with several arguments is one event.
A print to another file, a write to `sys.stdout.buffer` or to file descriptor 1, and a subprocess's output still go to the program's output.
