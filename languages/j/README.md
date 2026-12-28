# J

J runs inside its test runner's image, `worlds/j-test-runner`, which has J 9.7.
The runner's script is on the `run-program` branch of https://github.com/iHiD/j-test-runner.
`bin/run-program.sh` runs `jconsole run.ijs` in the folder.
Nothing is built, so the runner has no `bin/build-program.sh`.
A scenario takes about 0.19 seconds in the image, and about 0.15 seconds of that is J starting.
The image is built for x86-64 only and is emulated on an Apple Silicon Mac.

## What a program looks like

A program is `main.ijs`, a script that defines a verb named `main`.
The interop layer loads the script and then calls `main ''`.
The script starts with `coinsert 'maze'`, with the world's name in place of `maze`, and that brings the world's verbs into reach by name.
The space invaders world's locale is `spaceInvaders`, because a locale's name can't have an underscore in it.
The verbs keep the world's own names, such as `turn_left`.
Every J verb takes an argument, so a call with nothing to pass is `move ''`.
A verb that says yes or no returns 1 or 0, so `if. can_move '' do.` works.
A verb that returns nothing gives an empty result, so nothing is printed when it is the last sentence of a script.

A sentence outside a verb runs while the script loads, so a program can also be a list of calls with no `main`.
Those calls work, and they report line 0, because J gives no line number for a sentence of a script.
If the script defines no `main` and makes no call, the program stops with a message that says so.

If a program defines its own `move`, J finds that one first and the world's is silently replaced.
The interop layer loads every other `.ijs` file in the folder before `main.ijs`.

## How a program is started

The engine writes `run.ijs`, `interop.ijs` and the world's library next to the student's file.
`run.ijs` loads `interop.ijs` and calls `run_interop_`.
`run_interop_` opens the two pipes with the C library's `fopen`, sends `program_started`, loads the world's library and `main.ijs`, and calls `main`.
The interop function is `exec_interop_`, the verb `exec` in the `interop` locale.
A runner can add its own scripts by naming them in `INTEROP_SCRIPTS`, separated by spaces.
`run_interop_` loads them after the world's library and before `main.ijs`, in the `interop` locale.
They send their events with `event_interop_`, which escapes each field.
A student who runs the program by hand needs the two pipes, so the engine's `test` command is the way to run it.

## How a call finds its line

J's call stack (`13!:13`) exists only while debugging is on (`13!:0`), so `run_interop_` turns it on.
For each named verb on the stack, J gives the line it is on, counted from the start of its definition.
Before it loads `main.ijs`, the interop layer reads the file and works out, for each `name =:`, the line of the file that each line of the definition is on.
It counts as J does: the lines of `name =: {{`, `name =: 3 : 0` and `name =: verb define` start on the next line, and a `{{ }}` inside a definition belongs to the line it starts on.
`exec_interop_` takes the nearest verb on the stack that `main.ijs` defines, and looks its line up.
It finds `{{` and `}}` by their characters, so a string that holds one of them inside a definition of several lines can shift the lines after it.

These are the limits:

- The stack only has verbs that have a name. A call from a nameless `{{ }}` inside `main` reports the line of `main` that ran it.
- Inside `try.` and `catch.`, J keeps no stack for the verbs called in the block. A call there reports the line of the verb that holds the `try.`, which is right when the call is written in the block and is the line of the helper's call when it is inside a helper.
- A verb defined twice in `main.ijs` is found by its last `name =:` line.
- A verb defined in another `.ijs` file has no line, and a call from it reports the line of the verb of `main.ijs` that called it.

## Errors

J prints an error in a script with the script's line on the last line of its message, as `|[-5] main.ijs`.
`error_line` in `config.json` tells the engine how to read it.

J checks a definition's control words and spelling when it reads the definition.
It reports those errors on the definition's last line.
The interop layer changes that to the line with the mistake: J's message has the line's number in its definition for a control error, and the line's text for a spelling error.
An unmatched `{{` is reported on the last line of the file.

Most other mistakes, such as an unpaired parenthesis or a name that doesn't exist, are found when the line runs.
So the program runs up to that line, and the calls before it still play.
With debugging on, J stops where the error happened and runs the interop layer's `fail_interop_`, which prints J's message, adds the `|[-5] main.ijs` line, and stops the program with exit code 1.
J's message also has a line such as `|main[2]`, which counts from the start of the definition.
A program that catches its own errors with `try.` or `::` keeps doing so.

## Stopping and output

The interop layer stops the program with `2!:55`, which ends J at once.
A `try.` can't catch it.
`echo` writes to stdout.

## Features

The runner's `features-list` branch, https://github.com/iHiD/j-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The three feature branches below each add one script to `program/` in the runner, which `bin/run-program.sh` names in `INTEROP_SCRIPTS`.
Together they load in the order `lines.ijs`, `errors.ijs`, `stdout.ijs`.

The runner's `executed-lines` branch, https://github.com/iHiD/j-test-runner/pull/3, announces `programs.executed_lines`.

- `program/lines.ijs` puts a stop on every line of each verb that `main.ijs` defines, and makes its own verb J's latent expression.
  At each stop it reads J's stack, sends the changes, then sets J's immex phrase to `13!:4 ''`, which resumes the verb.
- The program sends `@line_started` before each line of those verbs.
  A line with control words, such as a one-line `if.`, is sent once, and again after each world call on it.
- It sends `@variable_changed` for each local that is new or has a new value, against the line that set it, and the same for the base locale's nouns.
  A verb's arguments are sent on its first line, apart from the `''` of a verb called with no argument.
  Values are J's own notation, with strings in quotes, cut at 200 characters.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.
- Sentences outside any verb send no lines, because J has no stops there.
  Nor do the lines inside a `try.` block, or a change that a verb's last line makes to its own locals.

The runner's `structured-errors` branch, https://github.com/iHiD/j-test-runner/pull/4, announces `programs.structured_errors`.

- `program/errors.ijs` wraps `fail_interop_`, so the error is sent before J's message is printed.
- `@error_raised` has J's error type, such as `domain error`, and the lines of J's message that explain it as the message.
  Its line is the one `fail_interop_` prints, and it has `file` and `raw`.
- An `open quote`, `spelling error` or `control error`, and a `syntax error` outside any verb, are of the kind `syntax`.
  Every other error is of the kind `runtime`.
- One `@error_frame_added` follows for each verb of `main.ijs` on J's stack, innermost first.

The runner's `stdout-per-line` branch, https://github.com/iHiD/j-test-runner/pull/5, announces `programs.stdout_per_line`.

- `program/stdout.ijs` replaces `echo`, `smoutput`, `stdout` and `tmoutput` in the `z` locale.
  Each sends `@stdout_written` with the text J would show, in place of writing to stdout.
- The line is the line of the nearest verb of `main.ijs` on J's stack, so a print inside a verb has that verb's line.
  A print outside any verb has no line.
- Text written with `1!:2 (2)` reaches stdout with no line.
