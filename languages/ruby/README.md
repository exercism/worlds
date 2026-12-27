# Ruby

Ruby runs inside its test runner's image, `worlds/ruby-test-runner`.
The runner's `bin/run-program.sh` is on https://github.com/iHiD/ruby-test-runner, and it has all three `programs` features, each on its own branch: `structured_errors` on `line-errors`, `stdout_per_line` on `output-events` and `executed_lines` on `line-trace`.
No branch has all three, so build the image from a local merge of those three branches.
They merge without conflicts.
Ruby has no build step, so the runner has no `bin/build-program.sh`.

A program calls a world's functions through the world's module, as in `Maze.move` and `Maze.can_move?`.
So a method of the student's own called `move` is a different method, and `Maze.move` still moves the character.
A student who writes `module Maze` and defines `self.move` inside it does replace the world's function, because Ruby adds to a module that already exists.

The interop layer escapes a tab, a new line and a backslash in a call's arguments, and reads them back in a reply.

The runner sends these events:

- `@line_started` for each line of `main.rb`, and one `@variable_changed` for each variable a line changed, with the line that changed it.
- `@stdout_written` for each write to `$stdout`, with the line that printed it.
- `@error_raised` for a syntax error, an exception or a timeout, and one `@error_frame_added` for each place in `main.rb` that was running.

The trace works like this:

- A change made by the last line of a method is sent when the method returns, and one made by the last line of the program is sent when the program ends.
- For `x = walk(2)`, the change to `x` arrives after the method's lines and names the calling line.
- A method's parameters arrive as changes on the line of its `def`, and a block's parameters arrive on the line where the block opens, each time it runs.
- A block written on one line, such as `2.times { Maze.move }`, starts no line of its own, so both calls belong to one run of that line.

It has these limits:

- Only `main.rb` is traced.
- A variable that is `nil` when it first appears isn't sent until it gets another value.
- After an error, the changes made by the line that failed are left out.
- A value such as a lambda prints with its address in memory, so it differs from run to run.
- After 10,000 lines the runner sends `@lines_stopped` and stops tracing.
