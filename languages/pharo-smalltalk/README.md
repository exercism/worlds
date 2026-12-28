# Pharo

Pharo runs inside its test runner's image, `worlds/pharo-smalltalk-test-runner`, which has Pharo 11.
The image is built for x86-64 only, so on an Apple silicon Mac it runs emulated.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/pharo-smalltalk-test-runner.

Pharo keeps its code in an image, which is a file that holds every class and object, and its VM starts from that file.
`bin/build-program.sh` runs once.
It copies the runner's `Pharo.image` to `program.image` in the student's folder, loads the world's class and `Interop` into it, compiles `main.st` without running it, and saves the image.
That file is about 62 MB.
The build takes about 1.3 seconds emulated.
`bin/run-program.sh` starts Pharo from `program.image` for each scenario and runs the compiled `main.st`.
A scenario takes about 0.85 seconds emulated, and Pharo takes about 0.6 seconds of that to start.

## What a program looks like

Exercism's Pharo exercises are classes in Tonel files, which the test runner loads into the image before it runs their tests.
A program here is `main.st`, which holds plain Smalltalk statements that run from top to bottom, as a Playground does.
So a line of the file is a line of the program, and the player can highlight it.
The file is compiled as one method.
A `!` has no special meaning in it, so it is not a chunk file for `pharo st`.

A world is a class, and its functions are class-side methods, so a call is `Maze move` or `SpaceInvaders shoot`.
Names are in camel case, so `turn_left` is `turnLeft`, `can_move` is `canMove` and `is_alien_above` is `isAlienAbove`.
A function that takes arguments is a keyword message that starts with its own name, such as `move: steps`.
The world's class and `Interop` are Tonel files next to `main.st`.

A program can declare its variables on a `| steps |` line at the top.
A lower-case name that is never declared is a variable too, as in a Playground.
A program has no methods of its own, so a block in a variable does the job of a function.

## How a call gets its line

`Interop exec:` walks the stack from its caller to the program's method, and asks Pharo for the source position of the statement that method is running.
It counts the lines before that position.
The same works inside blocks, however deep.
A call written over several lines reports the line its receiver is on.

## Errors

A syntax error stops the build, and the build script prints it as `main.st:3: ']' expected`, so the engine marks the line.
A name that starts with a capital letter and isn't a class, such as a misspelt `Maez`, also stops the build, as `main.st:3: Unknown name Maez`.
A message that an object doesn't understand, such as `Maze jump`, fails only when its line runs.

If the program stops with an `Error` or a `Halt`, the run script prints it as `main.st:4: ZeroDivide` and exits with 1, so the engine marks that line too.
If a process that the program forked stops with an error, Pharo prints its call stack with no line of `main.st`.
A `Warning` prints Pharo's call stack to the error output and the program carries on.

`Interop` stops the program with `Smalltalk exit:`, after flushing the output.
That is a primitive that ends the VM at once.
No `on:do:` handler can catch it, and no `ensure:` or `ifCurtailed:` block runs.
`Interop` makes one call at a time, so calls from another process work.
It opens the pipes and sends `program_started` on the first call, because the build loads it too.

## Output

`Transcript show:` and `Stdio stdout` both print to the program's output.
Pharo holds what they print in a buffer until the program ends.
If the engine stops a program after 10 seconds, what the program printed is lost.

## The editor

A Smalltalk comment sits between two double quotes and can end in the middle of a line.
The playground's editor colours everything from a `"` to the end of the line as a comment, so code after a comment on the same line is coloured as a comment.
The Tab key types a tab.

## Features

The runner's `features-list` branch, https://github.com/iHiD/pharo-smalltalk-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

`Interop event:` sends an event from the runner, such as `@line_started`, on the calls pipe.
Events wait in the pipe's buffer until the next call or `Interop flush`, which the runner sends before the program ends.
A `@line_started` that repeats the last thing sent is dropped, so a loop's condition on the loop's own line isn't sent twice.
`Interop stdout:line:` joins what the program prints on one line into one `@stdout_written`.
It sends that event when the text ends a line, when the program prints on another line, or before any other event or call.
The first event opens the pipes and sends `program_started`, as the first call does.

The three feature branches below each load their classes from `bin/program/` in the runner into the program's image at build.
`WorldsEvents` sends their events through `Interop`.

The runner's `executed-lines` branch, https://github.com/iHiD/pharo-smalltalk-test-runner/pull/3, announces `programs.executed_lines`.

- The build compiles `main.st` a second time with `WorldsLinesPlugin` as an Opal parse plugin, which adds calls to `WorldsLines` to the parsed program before the compiler binds any names.
  Every node of the student's code keeps its place in `main.st`.
  If that compile fails, the plain program is kept and the run doesn't announce the feature.
- The program sends `@line_started` before the first statement of each line, in `main.st` and in every block.
- An assignment sends `@variable_changed` with the value's `printString`, cut at 200 characters.
  A block's arguments are sent as it starts, against its first line.
- A statement that sends a message to a variable, such as `list add: 3`, sends the variable if its `printString` has changed.
  Messages that only read their receiver, such as `printString`, `do:` and arithmetic, send nothing.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/pharo-smalltalk-test-runner/pull/4, announces `programs.structured_errors`.

- A syntax error or an unknown capitalised name in the build sends `@error_raised` of the kind `syntax` or `compile`, with the line, the message, `file`, `start_column` and `raw`.
- An `Error` or a `Halt` that stops the run sends `@error_raised` of the kind `runtime`, with the error's class as its type.
- One `@error_frame_added` follows for each context of `main.st` on the stack, innermost first, as `main` or `block in main`.

The runner's `stdout-per-line` branch, https://github.com/iHiD/pharo-smalltalk-test-runner/pull/5, announces `programs.stdout_per_line`.

- The run puts a `WorldsTranscript` in the `Transcript` global, which sends every print through `Interop stdout:line:` in place of printing it.
- The line is the line of `main.st` that the program was running, found from the stack, so a print inside a block has the block's line.
- Text written to `Stdio stdout` reaches stdout with no line.
