# LFE

LFE (Lisp Flavoured Erlang) runs inside its test runner's image, `worlds/lfe-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/lfe-test-runner.
`bin/build-program.sh` copies the folder's modules to `build/src`, compiles them once, in about 0.6 seconds, and leaves the `.beam` files in `build/ebin`.
`bin/run-program.sh` runs `main:main/0` for each scenario, in about 0.17 seconds, nearly all of which is Erlang starting.
The compiler's warnings come back at the start of each scenario's error output.

A program is the module `main` in `main.lfe`, and it exports `main/0`.
A world is a module, so a program calls `(maze:move)` and `(maze:can-move?)`, with the world's name in place of `maze`.
Names use hyphens, so `turn_left` is `(maze:turn-left)` and the `space_invaders` world is the module `space-invaders`.
A function that returns a boolean ends in `?` and loses a leading `is-`, so `is_alien_above` is `(space-invaders:alien-above?)`.
A program can import a world's functions in its `defmodule`, with `(import (from maze (move 0)))` or `(import (rename maze ((turn-left 0) left)))`, and then call `(move)` and `(left)`.
A program's own `move` doesn't clash with `maze:move`.
If a program imports `move` and also defines it, the compiler gives the error "defining imported function move/0".

## How a call finds its line

LFE gives a function no way to learn the line it was called from.
Its compiler keeps a line number for each top-level form only, and a call in the last position of a function leaves nothing on the stack.
So each of a world's functions has a twin that takes the line, such as `(maze:move-at line)`.
The runner's build script runs `files/preprocess.escript` over its copy of the code before it compiles it.
The escript rewrites `(maze:move)` on line 7 into `(maze:move-at 7)`, and every line keeps its number.
It reads a file's `defmodule` with LFE's own reader, so it rewrites an imported `(move)` and a renamed `(left)` too.
It leaves comments, strings, characters, tuples such as `#(move 1)` and quoted lists such as `'(move)` alone.

The escript reads the rest of the code as text and not as LFE, which has these costs:

- A call that isn't written as a name after a `(` or a `[` reports line 0.
  `(funcall #'maze:move/0)`, `(: maze move)` and `(call 'maze 'move)` are the ones a student is likely to write.
- After `(import (from maze (move 0)))`, a variable named `move` that is bound in a `let`, as in `(let ((move 3)) ...)`, is rewritten too, and the build fails.
- A call with the wrong number of arguments, such as `(maze:move 3)`, fails when it runs with an error that names `maze:move-at/2`.
- The plain `(maze:move)` still exists, and reports line 0.
  A student who compiles the folder by hand, without the escript, gets that one.

## Running and stopping

LFE runs no code before `main:main/0`, so the interop layer opens the pipes and sends `program_started` on the first call, or when the runner calls `interop:connect/0` before the program starts.
One process holds both pipes and makes one call at a time, so calls from a spawned process work.
Erlang's line readers wait for a full buffer or the end of the file, so the interop layer reads each reply a byte at a time.

`interop:exec` stops the program with `halt`, which the student's code can't catch.

A compile error has the form `main.lfe:7: function missing/1 undefined`, and the engine marks its line.
LFE gives the line that the top-level form starts on, so an error inside a function is marked on the line of its `defun`.
A missing `)` is reported on the line of the form that is never closed.
If a program crashes, Erlang prints the error as a term such as `{badmatch,1},[{main,walk,1,[{file,"main.lfe"},{line,8}]}`.
`error_line` in `config.json` reads that form, so the engine marks the `defun` line of the innermost function of `main.lfe` in the stack.

## Building the image

The runner's Dockerfile downloads `rebar3` with `ADD --chmod=755 <url>`.
Docker Desktop's older builder leaves the file without its executable bit, and the build then stops with "Can't find rebar3".
On such a machine, build from a copy of the Dockerfile with `RUN chmod 755 /usr/local/bin/rebar3` after the `ADD`, and pass it with `docker build -f`.

## Features

The runner's `features-list` branch, https://github.com/iHiD/lfe-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The three features below put the runner's own Erlang modules in `program/` on the branch, which `bin/build-program.sh` compiles into the program's `build/worlds` folder.
LFE's compiler gives every expression in a function the line of its `defun`, so all three take their lines from one walk of the code, on the `executed-lines` branch.
The other two branches sit on that one.

The runner's `executed-lines` branch, https://github.com/iHiD/lfe-test-runner/pull/3, announces `programs.executed_lines`.

- The build compiles `main.lfe` as written, then again from a copy in which every form that starts a line is wrapped with its line, as `(worlds-at <line> ...)`.
  A walk that knows LFE's special forms turns each wrapper in an expression into a call that sends the line, and adds calls that send the variables bound by parameters, `let`, `let*` and patterns.
- A parse transform then gives the generated Erlang code the lines of those calls, so stack frames show the student's lines too.
- Values are printed as LFE prints them, such as `"maze"` and `#(point 1 2)`.
- Code inside a macro, a backquote, `lc`, `bc` or a threading macro gets no line calls of its own, and runs as part of the line that holds it.
- Nothing is added after a body's last expression, so a recursive call in last position stays a tail call.
- If the traced compile fails, the plain build runs, and `@launched` leaves out `programs.executed_lines`.
- After 10,000 lines the program sends `@lines_stopped` and carries on.

The runner's `structured-errors` branch, https://github.com/iHiD/lfe-test-runner/pull/4, announces `programs.structured_errors`.

- If `main.lfe` doesn't compile, the build compiles it again with `return` and sends each error as `@error_raised`, with `file` and `raw` and no `start_column`, because LFE gives no columns.
- LFE gives each error the line of its top-level form.
  When the error names a function or a symbol, the build sends the first line of that form where the name appears instead.
- Errors from `lfe_scan` and `lfe_parse` have the kind `syntax`, and only the first is sent.
  Other errors have the kind `compile`, with a type such as `undefined_function`.
- If the program crashes, the runner sends `@error_raised` with the kind `runtime`, LFE's description of the error, and one `@error_frame_added` for each frame in `main.lfe`, on the lines of the calls.

The runner's `stdout-per-line` branch, https://github.com/iHiD/lfe-test-runner/pull/5, announces `programs.stdout_per_line`.

- The runner gives the program a group leader that sends each print as `@stdout_written` before it replies, so prints arrive in order with the world calls.
- The walk turns each `io` and `lfe_io` print into a call that notes its line, because a print in the last position of a function leaves no frame on the stack.
- A print inside a macro takes the last line that started.
