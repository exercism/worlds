# CoffeeScript

CoffeeScript runs inside its test runner's image, `worlds/coffeescript-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/coffeescript-test-runner.
`bin/build-program.sh` compiles every `.coffee` file in the folder to JavaScript once, in about 0.1 seconds, and writes each `.js` file and its source map next to it.
`bin/run-program.sh` runs `node --enable-source-maps main.js` for each scenario, in about 0.04 seconds.
The image has CoffeeScript 2.7 and Node 26.

A world's functions are in camel case, such as `turnLeft()` and `canMove()`.
The student's file loads them with `{ move, turnLeft } = require './maze'`.
A program that assigns its own `move` replaces the world's function without an error, because CoffeeScript has one kind of assignment.

The interop layer reads the caller's line from the JavaScript stack.
Node applies the source maps to the stack, so it names lines of `main.coffee`, and the interop layer takes the nearest one.
The student's code has to stay in `main.coffee` for its lines to be reported.

The interop layer stops the program with `process.exit`, which the student's code can't catch.

Things a student would trip over:

- A compile error is in the compiler's form, `main.coffee:4:7: error: unexpected if`, and the engine marks its line.
- If a program crashes, the error output is Node's stack with `main.coffee` lines, and the engine marks the first one.
- CoffeeScript's source maps have no entry for the `return` it adds to the last line of a function.
  If that line starts with a name that doesn't exist, as in `nothing.here()`, the error is reported on the line above it.
  A call to one of the world's functions on such a line reports its own line.

## Features

The runner's `features-list` branch, https://github.com/iHiD/coffeescript-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/coffeescript-test-runner/pull/3, sits on `features-list` and also announces `programs.executed_lines`.

- Before each line of `main.coffee` runs, the runner sends `@line_started`.
- Before the next line starts, it sends `@variable_changed` for each variable the last line changed, cut to 100 characters.
- A function's parameters are sent on its first line, and a function's last line is sent as it returns.
- After 10,000 lines the runner sends `@lines_stopped`, and the program carries on without being traced.

`trace/register.mts` rewrites `main.js` as Node loads it, with the copy of the page's JavaScript tracer that the TypeScript runner uses, and finds each statement's line of `main.coffee` in `main.js.map`.
It moves the map's columns along by the code it added, so an error's stack still names the right places.
The variables are the names in `main.coffee`, so the compiler's own, such as a loop's counter `j`, are left out.

The runner's `structured-errors` branch, https://github.com/iHiD/coffeescript-test-runner/pull/4, sits on `features-list` and also announces `programs.structured_errors`.

- If `main.coffee` doesn't compile, `bin/build-program.sh` sends `@error_raised` with the kind `syntax`, the place, `SyntaxError` and the compiler's message.
- If the program stops with an error that nothing catches, the runner sends `@error_raised` with the kind `runtime`, then one `@error_frame_added` for each place in `main.coffee` that was running.
- The function the compiler wraps the program in isn't sent as a frame.

The runner's `stdout-per-line` branch, https://github.com/iHiD/coffeescript-test-runner/pull/5, sits on `features-list` and also announces `programs.stdout_per_line`.

- Each print reaches the engine as `@stdout_written`, with the line of `main.coffee` that printed it and the text, in order with the world's calls.
- A print inside a function names the line in the function.
- The text goes to the pipe in place of the program's output.

`stdout/stdout-per-line.mjs` puts its own write in place of `process.stdout.write`, as the TypeScript runner does, and the source maps give the line.
A subprocess's output still goes to the program's output.
