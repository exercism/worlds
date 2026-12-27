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
