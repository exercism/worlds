# Pyret

Pyret runs inside its test runner's image, `worlds/pyret-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/pyret-test-runner.
`bin/build-program.sh` compiles `main.arr` to JavaScript once, in about 0.4 seconds, and leaves the standalone program in the folder as `build/main.jarr`.
`bin/run-program.sh` runs it with Node for each scenario, in about 0.27 seconds, nearly all of which is Node loading the 9 MB file.
The image has Pyret 0.1.26 (`pyret-npm`) with its TypeScript compiler, and Node 26.

The `pyret` command starts a compile server that keeps running in the background.
The build script calls the compiler's own `pyret.js --build-runnable`, which leaves no process behind.

## What a program looks like

A world's functions are in kebab case, such as `turn-left()` and `can-move()`.
The student's file loads them with `include file("maze.arr")`, with the world's name in place of `maze`.
Statements at the top level of the file run in order.

```
include file("maze.arr")

move()
move()
turn-left()
```

Pyret has no `while` loop.
A program that runs until the world stops it uses a function that calls itself, as the examples for `solve-any-maze` and `scan-and-shoot` do.
Pyret keeps its own stack, so such a function can call itself any number of times.

A function body, an `if` branch or a `when` body with more than one statement needs `block:`.
Without it, the compiler refuses the program and names the line.

## How a call reaches the engine

`interop.js` is a Pyret module written in JavaScript, which Pyret loads with `import js-file("interop") as Interop`.
It opens the two pipes, writes each call and reads its reply with Node's `fs` module.
`Interop.exec(name, line, args)` sends one call and gives the reply's text.
`Interop.world-function(name, arity, returns)` makes one of a world's functions, and the world's library is a list of those:

```
move = Interop.world-function("move", 0, "")
can-move = Interop.world-function("can_move", 0, "boolean")
```

The interop layer stops the program with Node's `process.exit`, which Pyret code can't catch.

## How a call finds its line

Pyret gives a function no way to learn the line it was called from.
A function made by `world-function` is JavaScript, and Pyret calls it straight from the student's compiled code, so the student's function is on the JavaScript stack.
The interop layer reads the stack, takes the nearest frame of `main.arr`, and turns its position into a line of `main.arr` with the source map that Pyret keeps inside the built program.
Pyret's own error messages find their lines the same way.

This rests on three things about Pyret 0.1.26 that its documentation doesn't promise:

- A compiled function's name holds the SHA-256 of its module's address.
- The built program keeps each module's source map, and the interop layer reaches it through the `requirejs` function of the file it is bundled into.
- A source map's names hold the Pyret line.

If any of them changes, every call will report line 0, and the program will still run.

A world function passed as a value reports the line of the student's code that calls it.
In `each(lam(_): move() end, range(0, 3))` that is the line of the `lam`.
If the student's code hands the function to Pyret's library, as in `each(move, range(0, 3))`, the call reports the line of the `each`.

## Things a student would trip over

- A program that defines its own `move` doesn't compile, because Pyret refuses a name that shadows an included one.
  The error names both lines, and the engine marks the student's.
- `check:` and `where:` blocks are left out of the build, so tests in the file don't run.
- `print` adds no new line.
- A compile error names its place as `main.arr:4:0-4:5`, a parse error as `main.arr, 6:0-6:3`, and an error at run time as `main.arr: line 7, column 2`.
  `error_line` in `config.json` reads all three, and the engine marks the first one in the output.
- A world function called with the wrong number of arguments stops the program with Pyret's own arity error on that line.
- The student's code has to stay in `main.arr` for its lines to be reported.

## Features

The runner's `features-list` branch, https://github.com/iHiD/pyret-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The three feature branches below each sit on `features-list`.
Each adds a file that `bin/build-program.sh` loads into Pyret's compiler with `node -r`, or a file that `bin/run-program.sh` loads in front of the built program, or both.
Pyret's compiler is plain JavaScript whose modules call each other through their export objects, so these files replace some of its functions, with no change to Pyret itself.
The build uses the runner's own copy of Pyret's standalone file, `program-support/handalone.js`, which runs the loaded hooks once the runtime exists and when the program fails.

The runner's `executed-lines` branch, https://github.com/iHiD/pyret-test-runner/pull/3, adds `programs.executed_lines`.

- Once `main.arr` has passed the compiler's checks, `program-support/trace-compile.js` puts a call before each statement and after each binding and assignment.
  The calls compile to direct calls on Pyret's runtime, and every statement keeps its place.
- The program sends `@line_started` before each statement, and `@variable_changed` after each `x = ...`, `var x = ...`, `rec x = ...` and `x := ...`.
  Several statements on one line send one `@line_started`, and a one-line `if` sends its line again for the branch.
- A function's parameters, a method's parameters after `self`, a `for` loop's variables and the names bound by a `cases` branch or a `let` are sent at the start of the body, on the header's line.
  A change made from a function's result is sent with the calling line, after the function's lines.
- Values are written as Pyret's `torepr` writes them: `4`, `"two"`, `[list: 1, 2]`, `{x: 1, twice: <method>}`.
- After 10,000 lines the program sends `@lines_stopped` and no more lines or variables.
- If the traced build fails, the build compiles `main.arr` as it is, and `@launched` leaves the feature out.

The runner's `structured-errors` branch, https://github.com/iHiD/pyret-test-runner/pull/4, adds `programs.structured_errors`.

- If `main.arr` doesn't parse, the build sends `@error_raised` with the kind `syntax` and Pyret's name for the error as the type, such as `parse-error-next-token`.
- If it doesn't compile, the build sends one `@error_raised` with the kind `compile` for each error, with its own name, such as `unbound-id`, `duplicate-id` or `block-ending`.
- Each has Pyret's message, the line, `file`, `start_column`, `end_line` and `end_column`, with columns counted from 1.
  The messages name `main.arr` without its folder.
- If the program fails, it sends `@error_raised` with the kind `runtime`, the type of Pyret's exception (such as `message-exception` for a division by zero, or `user-exception` for `raise`), and the innermost place in `main.arr`.
  One `@error_frame_added` follows for each place in Pyret's stack, innermost first, each naming the student's function around it.

The runner's `stdout-per-line` branch, https://github.com/iHiD/pyret-test-runner/pull/5, adds `programs.stdout_per_line`.

- `print` and `display` write through one function on Pyret's runtime, which `program-support/stdout.js` replaces.
  Each print is sent as `@stdout_written` in place of reaching stdout.
- The line comes from the JavaScript stack and the source map of `main.arr`, as each world call finds its line, so a print inside a function has its own line.
- A print from the world's library has no line.

Combined, the traced build runs without the calls pipe, and a failed traced build is followed by a plain build that sends the errors, so each error is sent once.
