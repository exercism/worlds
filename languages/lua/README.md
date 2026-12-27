# Lua

Lua runs inside its test runner's image, `worlds/lua-test-runner`.
The runner's features are under "Features" below.
The image has Lua 5.5.
Nothing is built, and a scenario takes about 0.02 seconds.

A world's functions are global functions with the world's own names, such as `turn_left()`, and the student's file loads them with `require("maze")`.
A program that defines its own global `move` replaces the world's function without an error.
A `local function move()` hides it from that point in the file.

The interop layer finds the caller's line with `debug.getinfo`, by looking for the nearest frame in `main.lua`, so the student's code has to stay in that file for its lines to be reported.
Lua keeps no frame for a function that ends with a tail call.
So a call written as `return move()` inside a student's function is reported on the line that called that function.

The interop layer stops the program with `os.exit`, which `pcall` can't catch.
A `__gc` or `__close` handler doesn't run after the stop.

## Features

The runner's `features-list` branch, https://github.com/iHiD/lua-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/lua-test-runner/pull/3, announces `programs.stdout` and `programs.structured_errors`.

- If the code has a syntax error, the runner sends `@error_raised` with the kind `syntax`, the line, and `file` and `raw`.
- If the program stops with an error that nothing catches, the runner sends `@error_raised` with the kind `runtime`, then one `@error_frame_added` for each place in `main.lua` that was running.
- Lua's errors have no type, so the type is empty, and a function that ends with a tail call has no frame.

The line and the frames cover `main.lua` only.
The interop layer's stop with `os.exit` sends no error.

The runner's `executed-lines` branch, https://github.com/iHiD/lua-test-runner/pull/4, sits on `features-list` and also announces `programs.executed_lines`.

- Before each line of `main.lua` runs, the runner sends `@line_started`.
- Before the next line starts, it sends `@variable_changed` for each variable the last line changed, cut to 100 characters.
- A function's last line is sent as it returns, and the program's last line is sent when the program ends without an error.
- After 10,000 lines the runner sends `@lines_stopped`, and the program carries on without being traced.

The tracer is a `debug.sethook` hook, loaded with `lua -l trace_lines`.
The variables are the running function's locals and the globals the program adds.
A function's parameters are sent on its `function` line, and a function's closing `end` is left out.
A coroutine runs without the hook, so its lines aren't sent.
A 10,000-line trace takes about 0.13 seconds.

The runner's `stdout-per-line` branch, https://github.com/iHiD/lua-test-runner/pull/5, sits on `features-list` and also announces `programs.stdout_per_line`.

- Each print reaches the engine as `@stdout_written`, with the line of `main.lua` that printed it and the text, in order with the world's calls.
- A print inside a function names the line in the function, and a print from another file names the line in `main.lua` that led there.
- The text goes to the pipe in place of the program's output.

A file loaded with `lua -l stdout_per_line` puts its own `print`, `io.write` and file `write` method in place, and `debug.getinfo` gives the line.
A subprocess's output, such as from `os.execute`, still goes to the program's output.
