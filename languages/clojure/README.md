# Clojure

Clojure runs inside its test runner's image, `worlds/clojure-test-runner`.
It runs `bb --classpath . main.clj`, so the program runs in Babashka, as the track's tests do, with no build.
A scenario takes about 0.2 seconds on a Mac, where the image is emulated because Babashka's Alpine image is built for amd64 only.
A student who runs the program by hand needs the same `--classpath .`, so that `main.clj` can require `maze` and `interop`.

A function at run time has no dependable way to find the caller's line in Babashka.
So each of a world's functions is a macro in the world's namespace, and the macro passes the line of its own form to `interop/exec`.
A program can call `(move)`, and can't pass `move` as a value, so `(repeatedly 3 move)` is an error and `(repeatedly 3 #(move))` works.
A program that defines its own `move` after `(:require [maze :refer :all])` stops with the error "move already refers to #'maze/move".
Names use hyphens, so `turn_left` is `(turn-left)`.
A function that returns a boolean ends in `?` and loses a leading `is-`, so `is_alien_above` is `(alien-above?)`.

The interop layer stops the program with `System/exit`, which the student's code can't catch.
It makes one call at a time, so calls from a `future` or another thread work.

The playground's editor reads a `'` as the start of a string, so a quoted form such as `'[maze :refer :all]` is coloured as one up to the next `'` on its line.
It also colours a keyword inside a hyphenated name, such as the `when` in `when-not`.

## Features

The runner's `features-list` branch, https://github.com/iHiD/clojure-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.
