# Rust

Rust runs inside its test runner's image, `worlds/rust-test-runner`.
The runner's `bin/run-program.sh` has none of the `programs` features.
It builds `main.rs` with `rustc --edition 2024` and runs the program.
It doesn't use Cargo, so a program can use the standard library and no crates.
The compiler's warnings come back at the start of the program's error output.

A program starts with `mod maze;` and `use maze::*;`, with the world's name in place of `maze`.
The world's file brings in `interop.rs` itself.

`move` is a keyword in Rust, so the maze's function is `move_()`.
The library template adds the underscore to any function or argument named after a keyword.

Each of a world's functions has `#[track_caller]`, which gives `interop::exec` the line of the student's code that made the call.
If a program calls a function through a function pointer, such as `let step: fn() = move_;`, the call reports the function's line in the world's file.

Rust has no code that runs before `main`, so the interop layer opens the pipes and sends `program_started` on the first call.

`interop::exec` stops the program with `std::process::exit`, after flushing its output.
Nothing in the student's code can catch that, and no destructors run.
