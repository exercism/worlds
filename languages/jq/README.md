# jq

jq runs inside its test runner's image, `worlds/jq-test-runner`, which has jq 1.8.2.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/jq-test-runner.
`bin/build-program.sh` checks once that `main.jq` compiles, and writes the file to run to `.build/main.jq`, in about 0.02 seconds.
`bin/run-program.sh` runs that file for each scenario, in about 0.015 seconds.

## What a program looks like

A program is `main.jq`.
It starts with `include "maze";`, with the world's name in place of `maze`.
A world's functions keep their own names, such as `turn_left`.

```jq
include "maze";

def turn:
  if can_turn_left then turn_left
  elif can_move then .
  else turn_right
  end;

def solve: turn | move | solve;

solve
```

A jq filter normally only turns its input into outputs.
jq has a few filters that also do something outside the program, such as `input`, `debug` and `stderr`, and a world's functions are filters of that kind.

- A function that does something, such as `move`, makes its call and gives back its input unchanged.
  So calls join with a pipe, as in `move | turn_left`.
- A function that asks a question, such as `can_move`, makes its call and gives `true` or `false`.

A program runs with `null` as its input.

This costs the student one thing that a language with statements doesn't.
jq runs a filter once for each value that reaches it, so the student has to know how many values are flowing.
`(1, 2, 3) | move` moves three times, and `range(3) | move | turn_left` turns after each move.
`reduce range(3) as $step (.; move)` moves three times and gives one value, and `def solve: turn | move | solve;` loops for ever, because jq turns a call at the end of a function into a loop.
jq runs the parts of a program in a fixed order, left to right, so a program does the same thing on every run.

jq prints every value the program gives.
A program that ends without being stopped by the world prints its last value, which is `null` if it only called the world's functions.
Adding `| empty` to the end prints nothing.

If a program defines its own `move` after the `include`, jq uses the program's and says nothing.

## How a call reaches the engine

A jq program can't open a file, so it can't open the engine's two pipes.
The test runner's `bin/run-program.sh` connects them to the program's input and to its stderr.

- `Interop::exec` writes each call to stderr with jq's `stderr` function, as one line that starts with the character U+001E.
  The script passes each line with that character to the calls pipe, and leaves everything else on stderr.
- The replies pipe is the program's input.
  The program runs with `--null-input --raw-input`, so `Interop::exec` reads one reply with `input`.

So a program's own `input` or `inputs` takes a reply meant for a call, and the program then stops or hangs.
A program's own `debug` and `stderr` work as usual.

A jq function can't keep a value between calls, so the interop layer doesn't send `program_started`.
The engine doesn't need it.

`Interop::exec` stops the program with `halt` or `halt_error`, which `try` can't catch.

## How a call finds its line

jq gives a function no way to learn the line it was called from.
`$__loc__` gives the line it is written on, and not the caller's.
So each of a world's functions has a twin that takes the line, such as `move_at($line)`.
The build script first compiles the code as the student wrote it, so a compile error shows the student's own text.
Then it runs `files/preprocess.jq` over `main.jq`, which rewrites `move` on line 7 into `move_at(7)`.
Every line keeps its number.

`preprocess.jq` asks jq for the functions of each module that `main.jq` includes or imports, with `modulemeta`, and treats a function as a world's when its module also has the twin.
It follows `import "maze" as M;`, and rewrites `M::move` into `M::move_at(7)`.
It leaves comments and strings alone, and rewrites a call inside a string's `\(...)`.

The line is where the function is named, and that isn't always where it runs.
In `def walk: move;`, every move reports the line of that definition.

It reads the code as text and not as jq, which has these costs:

- If the program defines a function or a function's argument named `move`, no `move` in the file is rewritten, and a call to the world's `move` from that file reports line 0.
- `{move}` is short for `{move: .move}`, and the rewritten file then doesn't compile.
  The build script notices and runs the student's own file, and every call reports line 0.
- Only `main.jq` is rewritten, so a call from another module that the student writes reports line 0.
- The plain `move` still exists, and reports line 0.
  A student who runs the file by hand, without the build script, gets that one.

## Errors

A compile error has the form `jq: error: syntax error, unexpected '|' at <top-level>, line 5, column 1:`, and `error_line` in `config.json` reads that form.
jq reports a syntax error where it stopped reading, which can be the line after the mistake.
A call to a function that is never defined is a compile error, so the build finds it.
An error at run time, such as `jq: error (at <stdin>:3): Cannot index number with string ("b")`, has no line of the program in it, so the engine marks none.
The number in it counts the replies the program has read.

## Features

The runner's `features-list` branch, https://github.com/iHiD/jq-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

jq has no tracing hook and no parser library, so the runner's rewriter is written in jq.
The build runs it after the world's `preprocess.jq`, and writes a traced copy in which every line keeps its number.
If the traced copy doesn't compile, the program runs untraced, and `@launched` leaves out `programs.executed_lines` and `programs.stdout_per_line`.
An awk relay reads jq's stdout and stderr together and sends the calls and events on.

The runner's `executed-lines` branch, https://github.com/iHiD/jq-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- The program sends `@line_started` at the start of each pipe stage, `then` or `else` branch, argument after a `;`, and function body.
  jq runs a stage once for each value that reaches it, so a line is sent once, and again after a call or a binding.
- It sends `@variable_changed` for each binding of a `$name`: an `as` pattern, a `reduce` or `foreach` variable at the start of each update, and a function's `$` parameters at the start of its body.
  Values are shown as JSON, cut to 200 characters.
- The runner doesn't report `.`, the current input, which holds most of a jq program's state.
- After 10,000 lines the program sends `@lines_stopped`.

The runner's `structured-errors` branch, https://github.com/iHiD/jq-test-runner/pull/4, sits on `executed-lines` and adds `programs.structured_errors`.

- A compile error found by the build is sent with its line, `file`, `start_column`, `end_column` and `raw`.
  A message that starts with `syntax error` has the kind `syntax`, and only the first syntax error is sent.
- A runtime error is sent with the line that was running, because jq's own message names no line.
- A program stopped for running too long sends a `timeout` error with the line it was on.
- jq's errors have no type and no stack, so the type is empty and no frames are sent.

The runner's `stdout-per-line` branch, https://github.com/iHiD/jq-test-runner/pull/5, sits on `executed-lines` and adds `programs.stdout_per_line`.

- Each line the program prints is sent as `@stdout_written` with the line that was running, and also reaches stdout.
  That covers each value the program outputs, and the texts from `debug` and `stderr`.
- An output printed over several lines, such as an object, is one event for each line.
