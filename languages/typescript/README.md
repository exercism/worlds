# TypeScript

TypeScript runs inside its test runner's image, `worlds/typescript-test-runner`.
The runner's `bin/run-program.sh` has none of the `programs` features.
It runs `node main.ts` and nothing more.
Node removes the types as it loads each file, so nothing is built and a scenario takes about 0.1 seconds.
The types are not checked, so a type error never stops a run.
An enum, a namespace or a constructor parameter property stops the program with a syntax error, because Node can only remove types.
An import names its file with the extension, as in `import { move } from "./maze.ts"`.
The interop layer stops the program with `process.exit`, which the student's code can't catch.
