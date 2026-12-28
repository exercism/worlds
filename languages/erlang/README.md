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
A runner that sends its own events calls `interop:connect/0` before `main:main/0`, which opens the pipes and sends `program_started` straight away, so that it comes before the first event.

`interop:exec` stops the program with `halt`, which the student's code can't catch.
If a program crashes, Erlang prints the error as a term such as `{badmatch,true},[{main,main,0,[{file,"main.erl"},{line,8}]}`, and the engine doesn't find the line in that form.
A compile error has the form `main.erl:7:12:`, and the engine marks its line.

## Features

The runner's `features-list` branch, https://github.com/iHiD/erlang-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

All three of the features below put the runner's own modules in `program/` on the branch, which `bin/build-program.sh` compiles into the program's `.worlds` folder.
Each sits on `features-list`.

The runner's `structured-errors` branch, https://github.com/iHiD/erlang-test-runner/pull/3, announces `programs.structured_errors`.

- If `main.erl` doesn't compile, the build compiles it again with `return_errors` and sends each error as `@error_raised`, with `file`, `start_column` and `raw`.
- Errors from `erl_scan` and `erl_parse` have the kind `syntax`, and only the first is sent, because the compiler's later errors follow from it.
  Other errors have the kind `compile`, with a type such as `unbound_var`.
- If the program crashes, the runner sends `@error_raised` with the kind `runtime`, the error's tag as the type (such as `badmatch`), and one `@error_frame_added` for each frame in `main.erl`.
- A call in the last position of a function leaves no frame, so its caller is missing from the stack.
  The build turns off the compiler's type optimisation, which would otherwise make a call that it can prove will fail into such a call.
- A crash in a process the program spawns is not sent, and the interop layer's stop with `halt` sends no error.

The runner's `executed-lines` branch, https://github.com/iHiD/erlang-test-runner/pull/4, announces `programs.executed_lines`.

- The build compiles `main.erl` as written, then again with a parse transform that adds a call before each expression of every body with its line, and a call after each match that binds a new variable.
- The program sends `@line_started` before each line that runs, and `@variable_changed` for each new binding, with the value as Erlang writes it in code.
  A function's parameters and the variables bound by a `case`, `receive` or `catch` pattern are sent on the clause's line.
- Every node keeps its line, and nothing is added after a body's last expression, so a recursive call in last position stays a tail call.
- If the traced compile fails, the plain build runs, and `@launched` leaves out `programs.executed_lines`.
- After 10,000 lines the program sends `@lines_stopped` and carries on.

The runner's `stdout-per-line` branch, https://github.com/iHiD/erlang-test-runner/pull/5, announces `programs.stdout_per_line`.

- The runner gives the program a group leader that sends each print as `@stdout_written` before it replies, so prints arrive in order with the world calls.
  Processes the program spawns inherit it.
- A parse transform turns each `io:format`, `io:fwrite`, `io:put_chars`, `io:write` and `io:nl` call into a call that notes its line, because a print in the last position of a function leaves no frame on the stack.
- A print the rewrite can't see, such as one through `apply/3`, has an empty line.
