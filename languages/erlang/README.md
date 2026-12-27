# Erlang

Erlang runs inside its test runner's image, `worlds/erlang-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/erlang-test-runner.
`bin/build-program.sh` compiles the folder once with `erl -make`, in about 0.3 seconds, and leaves a `.beam` file next to each module.
`bin/run-program.sh` runs `main:main/0` for each scenario, in about 0.17 seconds, nearly all of which is Erlang starting.
The compiler's warnings come back at the start of each scenario's error output.

A program is the module `main` in `main.erl`, and it exports `main/0`.
It includes the world's header with `-include("maze.hrl").`, with the world's name in place of `maze`.
A world's functions are then called as local functions, such as `move()` and `can_move()`.
A function that returns a boolean keeps its name and returns `true` or `false`.

Erlang has no dependable way to find the caller's line at run time, because a call in the last position of a function leaves nothing on the stack.
So the world's header is a list of the world's functions, and it turns on the parse transform in `interop.erl`.
While the compiler builds `main.erl`, the transform rewrites each call to one of those functions, such as `move()`, into `interop:exec(move, Line, [], none)`.
It rewrites `fun move/0` the same way, and the call reports the line the `fun` is written on.
A world has no module of its own, so `maze:move()` and `apply(maze, move, [])` don't exist.
If a program defines its own `move/0`, the transform leaves that name alone, so the program's function runs and the compiler gives no error.

The transform has to be compiled before `main.erl`, so the folder has an `Emakefile` that names `interop` first.
A student who builds by hand runs `erl -make` in the folder, or `erlc interop.erl` and then `erlc main.erl`.

Erlang's line readers wait for a full buffer or the end of the file, so the interop layer reads each reply a byte at a time.
One process holds both pipes and makes one call at a time, so calls from a spawned process work.
Erlang runs no code before `main:main/0`, so the interop layer opens the pipes and sends `program_started` on the first call.

`interop:exec` stops the program with `halt`, which the student's code can't catch.
If a program crashes, Erlang prints the error as a term such as `{badmatch,true},[{main,main,0,[{file,"main.erl"},{line,8}]}`, and the engine doesn't find the line in that form.
A compile error has the form `main.erl:7:12:`, and the engine marks its line.

## Features

The runner's `features-list` branch, https://github.com/iHiD/erlang-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.
