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
