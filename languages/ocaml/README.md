# OCaml

OCaml runs inside its test runner's image, `worlds/ocaml-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/ocaml-test-runner.
`bin/build-program.sh` builds the folder once with `dune build ./main.exe`, in about a second, and leaves the program in the folder as `_build/default/main.exe`.
`bin/run-program.sh` runs that program for each scenario, in a few milliseconds.
The compiler's warnings come back at the start of each scenario's error output.

The folder is a dune project.
`files/dune` and `files/dune-project` describe it, so the runner's script needs to know nothing about the world.
A program can use the standard library and no other package.

A program starts with `open Maze`, with the world's name in place of `Maze`.
Function names are the world's own, such as `move ()` and `can_move ()`.
A program that defines its own `move` replaces the world's from that line on, as any OCaml definition does.

## How a call finds its line

OCaml has no way to pass the caller's line to a function, so `Interop.exec` reads the call stack and takes the nearest frame in `main.ml`.
The stack alone gives the wrong line for the last call in a function.
OCaml turns that call into a jump, so the function has no frame left, and the stack names the line that called the function.
So dune runs `files/keep_frames.ml` over `main.ml` before it compiles it.
`keep_frames.ml` wraps every call in `Interop.keep`, which the compiler can't see through, and each call then returns to the function that made it.

This has two costs:

- A function in `main.ml` that calls itself as its last step uses a little more of the stack each time.
  A loop written that way stops with `Stack_overflow` after tens of millions of rounds, long after the engine's 10 seconds if each round calls the world.
- A second file in the folder isn't rewritten, so a call from it reports the line of `main.ml` that led to it.

`keep_frames.ml` keeps every position in `main.ml`, so a compile error names the student's own line.
The engine marks that line from the compiler's `File "main.ml", line 5`.
If the build printed a warning, the engine marks the warning's line for a later exception, because the warning comes first in the output.

## Stopping the program

`Interop` stops the program with the runtime's own exit, after flushing every output channel.
It isn't an exception, so `try ... with _` in the student's code can't catch it, and no `at_exit` function runs.
`Interop` also turns on backtraces, so an exception that nothing catches prints the lines of `main.ml` it passed through.

## The editor

The playground's editor colours a comment from `(*` to the end of its line, so the later lines of a longer comment are coloured as code.

## Features

The runner's `features-list` branch, https://github.com/iHiD/ocaml-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The three features below sit on `features-list`.
The world's `keep_frames.ml` and `interop.ml` do their work, and each runner branch turns on its own feature with `WORLDS_FEATURES`.

The runner's `executed-lines` branch, https://github.com/iHiD/ocaml-test-runner/pull/3, adds `programs.executed_lines`.

- `bin/build-program.sh` builds the code as it is, then compiles `main.ml` to bytecode as well, so that dune writes its typed tree (`.main.eobjs/byte/dune__exe__Main.cmt`).
- It builds again in `_trace`, with `WORLDS_CMT` naming that typed tree.
  `keep_frames.ml` then adds a call before each line and after each variable is set, and keeps every line and column where it was.
- The program sends `@line_started` before each statement, `let`, function body, loop body, and `if` branch or `match` case on its own line.
  A statement on the same line as the one before it doesn't send the line again.
- It sends `@variable_changed` for each `let`, parameter, `match` case variable and `for` index, and after `:=`, `incr`, `decr`, a field or array set, and the changing functions of `Hashtbl`, `Buffer`, `Queue` and `Stack`.
- Values are shown as OCaml writes them, such as `Some [1; 2]`, `{ x = 1; y = 6 }` or `ref 2`, from each variable's type in the typed tree.
  `keep_frames.ml` writes a printer for each record and variant declared in `main.ml`.
  A function shows as `<fun>`, and a type from another module as `<abstr>`.
  A polymorphic value is shown from its form in memory, so `true` shows as `1`.
- Top-level values run after `program_started`, so their lines are sent.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.
- If the traced build fails, the program is built without the tracer calls, and the run's `@launched` leaves out `programs.executed_lines`.

The runner's `structured-errors` branch, https://github.com/iHiD/ocaml-test-runner/pull/4, adds `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` for each error in `main.ml` that dune prints, with the line, `file`, `start_column`, `end_line`, `end_column` and `raw`.
  OCaml's errors have no names, so the type is empty.
- The build parses `main.ml` on its own with `ocamlc -stop-after parsing`, because `keep_frames.ml` prints a syntax error in the same form as a type error.
  If that fails, the kind is `syntax`, and otherwise it is `compile`.
- If an exception reaches the top, `interop.ml` sends `@error_raised` with the kind `runtime`, the exception's name as the type, and one `@error_frame_added` for each frame in `main.ml`.
  Dune names everything in `main.ml` `Dune__exe__Main.<name>`, and `interop.ml` removes that prefix.
- A stack overflow has no frames, so it has no line.

The runner's `stdout-per-line` branch, https://github.com/iHiD/ocaml-test-runner/pull/5, adds `programs.stdout_per_line`.

- The build makes the same traced copy, and `keep_frames.ml` replaces each standard print on line N with `Interop.Out` functions that send `@stdout_written` with line N.
  The typed tree tells a standard print from the student's own function of the same name.
- This covers the `print_*` functions, `Printf.printf`, `Format.printf`, and `Printf.fprintf`, `output_string`, `output_char`, `output_bytes` and `Format.fprintf` on stdout.
  Other writes still reach stdout, with no line.
