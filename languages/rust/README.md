# Rust

Rust runs inside its test runner's image, `worlds/rust-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/rust-test-runner.
`bin/build-program.sh` builds `main.rs` once with `rustc --edition 2024`, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario.
The build doesn't use Cargo, so a program can use the standard library and no crates.
The compiler's warnings come back at the start of each scenario's error output.

A program starts with `mod maze;` and `use maze::*;`, with the world's name in place of `maze`.
The world's file brings in `interop.rs` itself.

`move` is a keyword in Rust, so the maze's function is `move_()`.
The library template adds the underscore to any function or argument named after a keyword.

Each of a world's functions has `#[track_caller]`, which gives `interop::exec` the line of the student's code that made the call.
If a program calls a function through a function pointer, such as `let step: fn() = move_;`, the call reports the function's line in the world's file.

Rust has no code that runs before `main`, so the interop layer opens the pipes and sends `program_started` on the first call.

`interop::exec` stops the program with `std::process::exit`, after flushing its output.
Nothing in the student's code can catch that, and no destructors run.

## Features

The runner's `features-list` branch, https://github.com/iHiD/rust-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/rust-test-runner/pull/3, also announces `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` with the kind `compile` for each error rustc reports, with the line, rustc's error code as the type, and `file`, `start_column`, `end_line`, `end_column` and `raw`.
  rustc's JSON output gives the positions.
- If the program panics, the runner sends `@error_raised` with the kind `runtime` and the type `panic`, then one `@error_frame_added` for each place in `main.rs` in the backtrace.
- If the stack overflows, the type is `stack overflow` and the error has no line.

The line and the frames cover `main.rs` only.

The runner's `executed-lines` branch, https://github.com/iHiD/rust-test-runner/pull/4, sits on `features-list` and adds `programs.executed_lines`.

- `build-program.sh` builds the code as it is, then builds it again from a copy of `main.rs` with a call to the tracer before each statement, written by a `syn` rewriter that moves no line.
- The program sends `@line_started` before each statement, and `@variable_changed` after each `let`, each assignment to a local variable, and for parameters and names bound by `for`, `if let`, `while let` and match arms.
- A loop's line is sent each time it goes round.
  Several statements on one line send it once, unless something between them calls a function, so each world call on a line gets its own step.
- After a method call on a variable (`v.push(1)`) or passing it as `&mut`, the variable is sent if its value changed.
- Values are the `Debug` text, such as `"bob"`, `[1, 2]` or `Point { x: 1, y: 2 }`, or `<value>` for a type with no `Debug`.
- The tracer writes to the calls pipe itself, so the lines before the first world call arrive before `program_started`.
- If the traced copy fails to compile, the build drops the tracing on the lines rustc names and tries once more, then falls back to the plain program.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

Only `main.rs` is traced.

The runner's `stdout-per-line` branch, https://github.com/iHiD/rust-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.

- `build-program.sh` adds one line to the end of a copy of `main.rs`, which replaces `println!` and `print!` with macros that pass `line!()`.
- The program sends `@stdout_written` with the line of each print, in place of stdout.

Prints in inline modules, `eprintln!`, and writes that bypass the macros (such as `io::stdout().write_all`) reach stdout or stderr with no line.
