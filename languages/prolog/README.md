# Prolog

Prolog runs inside its test runner's image, `worlds/prolog-test-runner`.
The runner's script is on the `run-program` branch of https://github.com/iHiD/prolog-test-runner.
`bin/run-program.sh` runs `swipl -g main -t halt main.pl` and nothing more.
The image has SWI-Prolog 10.1.
Nothing is built, and a scenario takes about 0.03 seconds.

A program is `main.pl`, and it defines `main/0`, which the runner calls once.
It loads the world's module with `:- use_module(maze).`, with the world's name in place of `maze`.
A world's functions are then predicates with the world's own names, such as `move` and `turn_left`.

## Questions succeed or fail

A function that returns a boolean, such as `can_move`, is a goal that succeeds for yes and fails for no.
So `can_move, move` and `( can_move -> move ; turn_left )` read as Prolog does.
A function that returns a number or a string would take one more argument for the result.
No world has one yet.

## Backtracking doesn't undo a call

A world call is a goal with a side effect, as `write/1` is.
Once `move` has succeeded, the character has moved.
If a later goal fails and Prolog backtracks over `move`, the character stays where it is.
Every world predicate succeeds or fails once and leaves no choice point, so backtracking into one never makes the call again.
The interop layer does nothing more about this: it can't take a move back, because the engine has already recorded it.

A student who writes `main :- move, can_move, move.` in a maze with a wall two cells ahead sees the character move once.
Then `main` fails, and Prolog prints `-g main: false` and exits with 1.
A search written with backtracking, such as "try left, and if that fails come back and try right", moves the character down the first path and leaves it there.
The student has to walk it back with their own calls.

## The line of each call

When `main.pl` loads, the interop layer rewrites each world call in it with `goal_expansion/4`, so `move` on line 7 becomes `interop:at(7, user:move)`.
The rewrite reaches every place Prolog treats as a goal: clause bodies, directives, and the arguments of `forall/2`, `\+`, `->` and other control predicates.
A call that Prolog only sees as data when the file loads is left as it was written, such as `G = move, call(G)` or `maplist([_]>>move, List)`.
Such a call reports the first line of the nearest clause of `main.pl` on the stack.
Only `main.pl` is rewritten, so a world call in another file a student loads reports that same clause line, or 0.

If a program defines its own `move/0`, Prolog prints "Local definition of user:move/0 overrides weak import from maze" and the program's predicate runs.

## Stopping and errors

`interop:exec` stops the program with `halt/1`.
SWI-Prolog's `halt/1` unwinds the stack before it exits, so some of the student's code still runs after the stop:

- A `catch/3` that catches everything, such as `catch(move, _, Recovery)`, runs its recovery goal, and then the program still stops. The goals after the `catch/3` don't run.
- The cleanup goal of a `setup_call_cleanup/3` runs, and so does a goal registered with `at_halt/1`.

A world call made from any of those stops the program again with the same exit code, and the engine never sees it.
If a recovery or cleanup goal loops for ever, the program runs until the engine's 10 second limit.

A syntax error has the form `main.pl:6:4:`, and the engine marks its line.
Prolog reports a missing full stop where the next clause starts, so the marked line can be the one after the mistake.
Prolog skips the clause with the syntax error and loads the others, so the program still runs, and world calls made before it reaches the missing clause still happen.
If the clause with the error is `main` itself, Prolog adds "Unknown procedure: main/1", because it finds its own library's `main/0` in its place.

The interop layer loads `library(prolog_stack)`, so an error that nothing catches prints the stack, and the engine marks the line of `main.pl` where it happened.
A misspelt predicate fails only when its line runs.

Prolog buffers what a program writes to standard output and prints it when the program ends, which includes the stop.

The interop layer opens the replies pipe with `bom(false)`.
Without it, SWI-Prolog reads the start of a file it opens to look for a byte order mark, which would wait for a reply that hasn't been asked for.

## Features

The runner's `features-list` branch, https://github.com/iHiD/prolog-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.
