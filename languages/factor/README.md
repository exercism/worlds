# Factor

Factor runs inside its test runner's image, `worlds/factor-test-runner`, which has Factor 0.102.
The image is built for x86-64 only, so on an Apple silicon Mac it runs emulated.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/factor-test-runner.

`bin/build-program.sh` runs once.
It compiles `main.factor`, the world's vocabulary and the interop layer, and saves Factor's whole image with them inside as `program.image` in the student's folder.
That file is about 94 MB.
The build takes about 0.7 seconds emulated.
`bin/run-program.sh` starts Factor from `program.image` for each scenario and runs the top-level code of `main.factor`.
A scenario takes about 0.2 seconds emulated, and Factor takes 0.18 seconds of that to start.
Without the build, each scenario compiled the three files again and took about 0.4 seconds.

The runner's Dockerfile builds Factor from source, which is slow under emulation.
To build the image on a Mac, start from the deployed image and add the runner's files, with a Dockerfile of two lines: `FROM <the deployed Factor test runner image>` and `COPY . .`.

A program is `main.factor`.
It starts with three lines: a `USING:` line, a `FROM:` line that names the world's words, such as `FROM: maze => move turn-left turn-right ;`, and `IN: main`.
Factor needs the `IN:` line before a program can define a word.
A world's vocabulary uses hyphens, so Space Invaders is `space-invaders`, in `space-invaders/space-invaders.factor`.
Names use hyphens, so `turn_left` is `turn-left`.
A function that returns a boolean ends in `?` and loses a leading `is-`, so `can_move` is `can-move?` and `is_alien_above` is `alien-above?`.
It leaves `t` or `f` on the stack.

The starter uses `FROM:` because Factor's `sequences` vocabulary has its own `move`.
With `USING: maze sequences ;`, Factor stops at the first `move` with the error "The name 'move' resolves to more than one word".
A word named in `FROM:` wins over every vocabulary in `USING:`, so the program can use `sequences` as well.
A student who runs the program by hand runs `factor -roots=. main.factor` in the folder, so that Factor finds the `maze` and `interop` vocabularies.

## How a call gets its line

A word in Factor can't see the line of the code that called it.
So each of a world's functions is a parsing word, defined with `SYNTAX:`.
When the parser reaches `move` on line 4, the parsing word adds `0 narray "move" 4 interop:exec drop` to the code that is being compiled.
The call carries its own line wherever it is: at the top level, in a word, or in a quotation such as `[ move ] times`.

A parsing word runs when the code is read, so a program can't pass one as a value.
`[ move ]` is the way to pass a call around.

If a program defines its own `move` after `IN: main`, Factor uses the program's word and gives no warning.

## Errors

A program that doesn't parse stops the build, and the engine marks the line.
That covers a word that doesn't exist, a missing `]` or `;`, and a name that is in two vocabularies.
Factor prints these as the file's name, a blank line, then the line number and the line, so `config.json` has an `error_line` for that form.

A word with a wrong stack effect doesn't stop Factor's parser.
Factor keeps the error and raises it when the word is called.
The build script prints those errors itself and exits with 1, so the student sees them as compile errors.
Each is reported as `main.factor: 7`, where 7 is the line the word's definition starts on.
The line inside the definition that is wrong is unknown.

An error at run time, such as "Sequence index out of bounds", is printed with Factor's call stack and no line, and the engine marks none.
An error from a world's rules, such as walking into a wall, has its line, because the call carries it.

If a program leaves a vocabulary out of `USING:`, Factor finds the word anyway.
It prints a note that starts "Restarts were invoked adding vocabularies to the search path", with the `USING:` line to copy, and that note is at the start of each scenario's output.

`interop:exec` stops the program with `exit`, after flushing its output.
`exit` is not an error, so `recover` can't catch it, and a `cleanup` or `finally` quotation doesn't run.
A quotation that the program added with `add-shutdown-hook` still runs after the stop.
The interop layer makes one call at a time, so calls from another thread work.
It opens the pipes and sends `program_started` on the first call, because the build loads the interop layer too.

## The editor

The playground's editor colours everything from a `!` followed by a space to the end of the line as a comment.
So after a word that ends in `!`, such as `push!`, the rest of the line is coloured as a comment.
The editor splits a name at each hyphen, so it colours the `if` in `if-empty`.

## Features

The runner's `features-list` branch, https://github.com/iHiD/factor-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
