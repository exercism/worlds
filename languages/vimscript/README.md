# Vim script

Vim script runs inside its test runner's image, `worlds/vimscript-test-runner`, which has Vim 9.2.
The runner's `bin/run-program.sh` is on the `run-program` branch of https://github.com/iHiD/vimscript-test-runner (https://github.com/iHiD/vimscript-test-runner/pull/1).
It starts Vim in silent Ex mode with no vimrc and sources `main.vim`.
Nothing is built, so the runner has no `bin/build-program.sh`, and a scenario takes about 0.02 seconds.

A program is `main.vim`, and it loads a world's functions with `source maze.vim`.
Vim only allows a global function's name to start with a capital letter, so `turn_left` is `TurnLeft()`, as the functions in the Vim script track's exercises are named.
A statement that calls one starts with `call`, as in `call Move()`.
A function that says yes or no returns `1` or `0`, so a condition is written `if CanMove()`.
The interop function is `interop#exec`, because a name with a `#` in it is Vim's form of a module prefix.

A program that defines `function Move()` stops with Vim's error E122 on that line, because the function already exists.
With `function! Move()` the program's function replaces the world's and Vim gives no error.

A program in Vim9 script (a first line of `vim9script`) runs too.
It calls a world's functions with the global prefix, as in `g:Move()`.

The interop layer reads the caller's line from `expand('<stack>')`.
Vim gives a line inside a function relative to the function, so the layer asks Vim where the function was defined, with `:verbose function`, and adds the two.
It takes the nearest frame that belongs to `main.vim`, so the student's code has to stay in that file for its lines to be reported.
A call on a continuation line (one that starts with `\`) is reported on the line where its command starts.

Vim can't read a named pipe one line at a time, so the interop layer starts `cat` on the replies pipe as a job and reads the job's channel.
Vim stops `cat` when the program ends.
Each call opens the calls pipe, writes one line and closes it, which relies on the engine holding that pipe open.

The interop layer stops the program with `:cquit 1` after a failed call and `:qall!` once the scenario is complete.
Neither can be caught: a `catch` or `finally` block around the call doesn't run, and a `VimLeave` autocommand added by the program doesn't run either.

`echo`, `echon` and `echomsg` write to the output.
The output starts with an empty line, because `echo` writes its new line before the text.

Sourcing a file in Vim normally carries on after a line fails.
The runner sources `main.vim` inside a `try`, so the program stops at its first error.
The runner prints Vim's message and the place, such as `main.vim, line 5`, and the engine reads the line from it through `error_line` in `config.json`.
Vim gives a line inside a function relative to the function, so the engine marks an error inside a function on the top-level line that called it.
Vim script has no compile step, so a misspelt command is an error only when its line runs, and the calls before it still happen.
A missing `endif`, `endwhile` or `endfor` is reported on the line after the last line of the file.

The playground's editor reads a `"` as the start of a comment, so a string in double quotes is coloured as a comment.

## Features

The runner's `features-list` branch, https://github.com/iHiD/vimscript-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/vimscript-test-runner/pull/3, announces `programs.executed_lines`.

- `lib/worlds-trace.vim` copies `main.vim` into a temporary folder, with a call to the tracer at the start of each line that runs, such as `call Worlds_line(12, s:, {}) | let x = Walk(2)`.
  Vim runs a sourced file one line at a time and `|` separates commands, so every line keeps its number.
- The tracer reads a function's variables from its `l:` dictionary, and the globals and script variables from `g:` and `s:`.
  It sends a change when the next line starts or the function returns, so a variable set from a function's result names the calling line after the function's lines.
- A function's parameters are sent with its first line, and the closing line of a loop sends the loop's line again before each new pass.
- The tracer keeps its events in a list, and the interop layer calls `Worlds_flush()` before each call, so the events and the calls reach the engine in order.
- A program in Vim9 script runs untraced, because Vim9's compiled functions have no `l:` dictionary.

The runner's `structured-errors` branch, https://github.com/iHiD/vimscript-test-runner/pull/4, announces `programs.structured_errors`.

- The branch adds `bin/build-program.sh`, which parses `main.vim` with vim-vimlparser once, before any run.
  A mistake it finds, including one in a function that never runs, is sent as a `syntax` error with its line and column, and no scenario runs.
- An error while the program runs is sent with its code, such as `E121`, and a frame for each running function of `main.vim`, from Vim's `v:stacktrace`.

The runner's `stdout-per-line` branch, https://github.com/iHiD/vimscript-test-runner/pull/5, sits on `executed-lines` and announces `programs.stdout_per_line`.

- The tracer catches the program's messages with `redir`, and sends them at each line with the line that printed them.
- A message printed after a call, as in `echo Greet()`, names the line that made the call.
