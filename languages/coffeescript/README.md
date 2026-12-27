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
