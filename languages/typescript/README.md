# TypeScript

TypeScript runs inside its test runner's image, `worlds/typescript-test-runner`.
The runner's `bin/run-program.sh` is on https://github.com/iHiD/typescript-test-runner, and it has the `stdout`, `executed_lines` and `stdout_per_line` features of the `programs` group.
`executed_lines` is on the `executed-lines` branch (https://github.com/iHiD/typescript-test-runner/pull/3), and `stdout_per_line` on the `stdout-per-line` branch (https://github.com/iHiD/typescript-test-runner/pull/4).
It runs `node main.ts` with a hook that rewrites `main.ts` as Node loads it, using a copy of the code that traces JavaScript in the page.
Only `main.ts` is traced.
Node removes the types as it loads each file, so nothing is built and a scenario takes about 0.1 seconds.
The types are not checked, so a type error never stops a run.
An enum, a namespace or a constructor parameter property stops the program with a syntax error, because Node can only remove types.
An import names its file with the extension, as in `import { move } from "./maze.ts"`.
The interop layer stops the program with `process.exit`, which the student's code can't catch.

## Features

The runner's `features-list` branch, https://github.com/iHiD/typescript-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/typescript-test-runner/pull/5, sits on `features-list` and also announces `programs.structured_errors`.

- If Node can't read `main.ts`, as when removing the types fails, the runner sends `@error_raised` with the kind `syntax`, the line, the type `SyntaxError`, and `file` and `raw`, and the program makes no calls.
- If the program stops with an error that nothing catches, the runner sends `@error_raised` with the kind `runtime` and the error's `name` as the type, then one `@error_frame_added` for each place in `main.ts` in the stack.

A module loaded with `node --import` listens for `uncaughtExceptionMonitor`, so Node still prints the error and exits as before.
The type and the function names follow what JavaScript in the page sends, and a runtime error has no column.
`process.exit`, and the interop layer's stop after a failed call, send no error.

The runner's `stdout-per-line` branch, https://github.com/iHiD/typescript-test-runner/pull/4, sits on `features-list` and also announces `programs.stdout_per_line`.

- Each print reaches the engine as `@stdout_written`, with the line of `main.ts` that printed it and the text, in order with the world's calls.
- A print inside a function names the line in the function, and a print from another file names the line in `main.ts` that led there.
- The text goes to the pipe in place of the program's output.

A module loaded with `node --import` puts its own function in place of `process.stdout.write`, so each `console.log` is one event, and the stack of a new `Error` gives the line.
`console.error` still goes to the error output, and a subprocess's output still goes to the program's output.
