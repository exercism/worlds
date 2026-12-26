# Perl

Perl runs inside its test runner's image, `worlds/perl5-test-runner`.
The runner's `bin/run-program.sh` has none of the `programs` features.
It runs `perl -I. main.pl` and nothing more.
The image has Perl 5.44.
Nothing is built, and a scenario takes about 0.01 seconds.

A world is a module with a PascalCase name, such as `SpaceInvaders`, and the student's file loads it with `use Maze;`.
The module exports the world's functions with their own names, such as `turn_left()`.
A function that says yes or no returns Perl's true or false.
A program that defines its own `sub move` replaces the world's function.
With `use warnings`, Perl prints "Subroutine move redefined" and carries on.

The interop layer finds the caller's line with `caller`, by looking for the nearest frame in `main.pl`, so the student's code has to stay in that file for its lines to be reported.
Perl normally reports the first statement of a block on the line that opens the block.
The interop layer sets the `0x04` bit of `$^P` when it loads, which switches that off for the rest of `main.pl`, so each call has its own line.
A call written as `goto &move` is reported on the line that called the student's function.

The interop layer stops the program with `exit`, which `eval` can't catch.
An `END` block and an object's `DESTROY` still run after the stop.
