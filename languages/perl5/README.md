# Perl

Perl runs inside its test runner's image, `worlds/perl5-test-runner`.
The runner's features are under "Features" below.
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

## Features

The runner's `features-list` branch, https://github.com/iHiD/perl5-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/perl5-test-runner/pull/3, announces `programs.stdout` and `programs.structured_errors`.

- If the code has a syntax error, the runner sends `@error_raised` with the kind `syntax`, the line, and `file` and `raw`.
- If the program stops with an error that nothing catches, the runner sends `@error_raised` with the kind `runtime`, then one `@error_frame_added` for each place in `main.pl` that was running.
- The type is the class when the program dies with an object, and empty when it dies with text, which is how Perl's own errors come.

The line and the frames cover `main.pl` only.
The interop layer's stop with `exit` sends no error.

The runner's `executed-lines` branch, https://github.com/iHiD/perl5-test-runner/pull/4, sits on `features-list` and also announces `programs.executed_lines`.

- Before each line of `main.pl` runs, the runner sends `@line_started`.
- Before the next line starts, it sends `@variable_changed` for each variable the last line changed, cut to 100 characters.
- A function's last line is sent as it returns, and the program's last line is sent when the program ends without an error.
- After 10,000 lines the runner sends `@lines_stopped`, and the program carries on without being traced.

The tracer is a debugger module loaded with `perl -d:WorldsTrace`, and it reads the lexical variables with PadWalker, which the branch adds to the image.
Each statement is a run of its line, so two statements on one line show the line twice.
A `foreach` loop's new value is sent on the line of the loop body's last statement, because the loop sets it without a statement of its own.
A variable declared by the program's very last statement isn't sent.
A 10,000-line trace takes about 0.1 seconds.

The runner's `stdout-per-line` branch, https://github.com/iHiD/perl5-test-runner/pull/5, sits on `features-list` and also announces `programs.stdout_per_line`.

- Each print reaches the engine as `@stdout_written`, with the line of `main.pl` that printed it and the text, in order with the world's calls.
- A print inside a function names the line in the function, and a print from another file names the line in `main.pl` that led there.
- The text goes to the pipe in place of the program's output.

A module loaded with `perl -MWorldsStdout` ties `STDOUT`, so each `print`, `printf`, `say` and `syswrite` reaches it whole, and `caller` gives the line.
A subprocess's output, such as from `system`, still goes to the program's output.
