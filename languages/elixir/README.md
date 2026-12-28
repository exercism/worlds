# Elixir

Elixir runs inside its test runner's image, `worlds/elixir-test-runner`.
It runs `elixir -r "*.ex" main.exs`, which loads the interop layer and the world's library and then runs the program, in about 0.35 seconds for each scenario.
A student who runs the program by hand needs the same `-r "*.ex"`, because `import Maze` only works once `maze.ex` is loaded.

Elixir has no dependable way to find the caller's line at run time, because a call in the last position of a function leaves nothing on the stack.
So each of a world's functions is a macro in the world's module, and the macro passes the caller's line to `Interop.exec`.
A program can call `move()` after `import Maze`, and can't capture it as `&move/0`.
A program that calls `Maze.move()` without the import needs `require Maze` first.
A function that returns a boolean ends in `?` and loses a leading `is_`, so `is_alien_above` is `alien_above?()`.

Elixir's line readers wait for 256 bytes or the end of the file, so the interop layer reads each reply a byte at a time.
One process holds both pipes and makes one call at a time, so calls from a `Task` or another process work.
The interop layer stops the program with `System.halt`, which the student's code can't catch.

## Features

The runner's `features-list` branch, https://github.com/iHiD/elixir-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

## Features

The runner's `structured-errors` branch, https://github.com/iHiD/elixir-test-runner/pull/3, announces `programs.stdout` and `programs.structured_errors`.

- If Elixir can't parse the code, the runner sends `@error_raised` with the kind `syntax`, the line, and `file`, `start_column` and `raw`.
- If Elixir can't compile part of it, such as a call to an undefined function, the runner sends one `@error_raised` with the kind `compile` for each error.
- If the program raises, throws or exits with a reason other than `:normal` or `:shutdown`, the runner sends `@error_raised` with the kind `runtime`, then one `@error_frame_added` for each place in `main.exs` that was running, with the function as `Module.function/arity`.

The line and the frames cover `main.exs` only.
The interop layer's stop with `System.halt` sends no error.

The runner's `executed-lines` branch, https://github.com/iHiD/elixir-test-runner/pull/4, announces `programs.stdout` and `programs.executed_lines`.

- `LineTracer` parses `main.exs`, adds a call to the tracer before each expression with the expression's line, and runs the result.
- It first compiles the program as written without running it, so the warnings about unused variables are Elixir's own.
- The program sends `@line_started` before each line of `main.exs`, and `@variable_changed` for each variable that a line changed, read with `binding()`.
- A `for` line is sent each time the loop goes round, and a variable set from a block, as in `x = if ...`, names the line of the assignment.
- A call in the last position of a function stays a tail call, so a recursive solution runs as it does untraced.
- Values are written as `inspect/2` writes them.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `stdout-per-line` branch, https://github.com/iHiD/elixir-test-runner/pull/5, announces `programs.stdout` and `programs.stdout_per_line`.

- The runner sets its own group leader for the program, which sends each print as `@stdout_written` before it replies, so prints arrive in order with the world calls.
  Processes the program spawns inherit it.
- The runner turns each `IO.puts`, `IO.write`, `IO.inspect`, `IO.binwrite` and `:io` print call in `main.exs` into a call that notes its line, because a print in the last position of a function leaves no frame on the stack.
  Pipes and captures such as `&IO.puts/1` are covered.
- A print the rewrite can't see, such as `dbg`, takes the innermost line of `main.exs` on the stack, or an empty line.
