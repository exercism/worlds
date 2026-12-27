# TypeScript

TypeScript runs inside its test runner's image, `worlds/typescript-test-runner`.
The runner's `bin/run-program.sh` is on https://github.com/iHiD/typescript-test-runner, and it has the `stdout` and `executed_lines` features of the `programs` group.
`executed_lines` is on the `executed-lines` branch (https://github.com/iHiD/typescript-test-runner/pull/3).
It runs `node main.ts` with a hook that rewrites `main.ts` as Node loads it, using a copy of the code that traces JavaScript in the page.
Only `main.ts` is traced.
Node removes the types as it loads each file, so nothing is built and a scenario takes about 0.1 seconds.
The types are not checked, so a type error never stops a run.
An enum, a namespace or a constructor parameter property stops the program with a syntax error, because Node can only remove types.
An import names its file with the extension, as in `import { move } from "./maze.ts"`.
The interop layer stops the program with `process.exit`, which the student's code can't catch.

## Features

The runner's `features-list` branch, https://github.com/iHiD/typescript-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
