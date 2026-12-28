# 8th

8th runs inside its test runner's image, `worlds/8th-test-runner`.
The runner's script is on the `run-program` branch of https://github.com/iHiD/8th-test-runner.
`bin/run-program.sh` runs `8th main.8th` and nothing more.
The image has the free edition of 8th 26.08.
Nothing is built, and the runner has no `bin/build-program.sh`.
A scenario takes about 0.2 seconds in the image emulated on a Mac, because the image is `linux/amd64` only.
8th takes 0.13 seconds of that to start.

The runner's Dockerfile unzips 8th with a password held in the repo's secrets, so the image can't be built from a checkout alone.
To build it on your machine, start from the deployed image and add the script, with a Dockerfile of two lines: `FROM <the deployed 8th test runner image>` and `COPY bin/run-program.sh bin/run-program.sh`.
On a branch with features, such as `all-features`, add a third line, `COPY bin/worlds-*.8th bin/`.

A program starts with `"maze.8th" f:include`, with the world's name in place of `maze`.
A world's functions are words in kebab case, such as `move` and `turn-left`.
A function that answers yes or no ends in a question mark and has no `is`, such as `can-move?` and `alien-above?`, and leaves `true` or `false` on the stack.
A program needs no `bye` at its end.

## How a call gets its line

8th gives a word no way to learn the line of the code that calls it.
So the library reads `main.8th` itself.
It puts the line number in front of each of the world's words, so that `move` on line 4 becomes `4 interop:line move`, and `' move` becomes `( 4 interop:line move )`.
Then it runs that text with `eval` and ends the program.
8th never reads the rest of `main.8th` in the usual way.

This has some effects on a student's program:

- The library runs the lines after the one that includes it.
  Whatever else is on that line is dropped.
- Only `main.8th` gets line numbers.
  A call in another file that the program includes is reported on line 0.
- A world's word inside a string is left as it is, if the string starts and ends on one line.
  In a string that runs over several lines, a world's word on a later line gets the line number put in front of it.
- If a program defines its own `move`, 8th prints `Redefining: user:move` and uses the program's word.
- If a word that starts with `:` has no `;` to end it, the library stops the program with an error that says so.

## Errors

The library sets 8th's `handler`, so an exception prints as `Exception: Unknown nosuchword: at main.8th:6` and the program ends with exit code 1.
The engine marks that line.
The line is the one that 8th was reading at the top level of the file.
So an exception inside a word is reported on the line that started the word running, and the line inside the word is unknown.
8th doesn't pass a stack underflow to the handler.
It prints `Program crashed: stack underflow` with no line, and the engine marks none.

`interop:exec` stops the program with `die`, after flushing its output.
`die` is not an exception, so nothing in the student's code can catch it.
A word that the program added with `onexit` still runs after the stop.

## Features

The runner's `features-list` branch, https://github.com/iHiD/8th-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

Each feature branch adds one file, `bin/worlds-*.8th`, which `bin/run-program.sh` loads before `main.8th`.
Each file defines a `user:eval`, which the library's `eval` finds first, so it can change the program's text before 8th runs it.

The runner's `executed-lines` branch, https://github.com/iHiD/8th-test-runner/pull/3, announces `programs.executed_lines`.

- The runner puts a call at the start of each line of `main.8th`.
  Inside a word, 8th compiles the call into the word, so it runs each time the word runs.
- The program sends `@line_started` before each line, and `@variable_changed` for each `var` or `var,` whose value has changed.
  A string is shown in quotes, and other values as `>s` shows them.
  Values on the data stack aren't sent.
- Each of the program's words tells the runner when it starts and ends, so a variable set by the line that called a word is sent with that line.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/8th-test-runner/pull/4, announces `programs.structured_errors`.

- An exception or a crash is sent as `@error_raised`, with an empty type, because 8th's errors have no class.
- `Unknown <word>` is a `compile` error, a string or JSON literal with no end is a `syntax` error, and anything else is a `runtime` error.
- A crash, such as a stack underflow, has no line unless the executed lines feature is there too.
  With it, a runtime error gets the line that was running and one `@error_frame_added` for each word that was running.

The runner's `stdout-per-line` branch, https://github.com/iHiD/8th-test-runner/pull/5, announces `programs.stdout_per_line`.

- The runner puts the line in front of each `.`, `cr`, `space`, `puts` and `putc`, and sends each print as `@stdout_written` with that line.
- A print through `G:.` or `G:puts` is sent with no line, and one through `G:cr`, `con:` words or `f:stdout` isn't sent.
