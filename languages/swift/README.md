# Swift

Swift runs inside its test runner's image, `worlds/swift-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/swift-test-runner.
`bin/build-program.sh` builds every `.swift` file in the folder once with `swiftc -wmo`, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario.
The image is built for x86-64 only, so on an Apple Silicon Mac it runs under emulation, where the build takes about 2.2 seconds and a scenario about 0.16 seconds.
The compiler's warnings come back at the start of each scenario's error output.

The program is `main.swift`, and its top-level code runs from the first line.
The build uses the compiler's default language mode, Swift 5, so a function in `main.swift` can read and change the file's top-level variables.
The interop layer imports only the C library, and a program that adds `import Foundation` takes about a second longer to build the first time.

A world's functions are global functions with camelCase names, such as `turnLeft()`, and the program needs no `import` to call them.
Each function's last parameter is `line: Int = #line`, which Swift fills in with the line of the code that makes the call.
A program that stores a function in a variable, as in `let step = move`, gets a function that takes the line as an argument.
A program that defines its own `move()` compiles, and its calls to `move()` then reach its own function, because Swift prefers the function that has no parameter with a default value.

A program that calls none of the world's functions never opens the pipes and never sends `program_started`, because Swift runs nothing before `main.swift` starts.
The interop layer makes one call at a time and has no lock, so calls from several threads or tasks at once will mix up their replies.
`Interop.exec` stops the program with `_exit`, after flushing its output.
Nothing in the student's code can stop that: no `catch` block, `defer` block or `atexit` handler runs.

A crash such as an array index out of range stops the program with Swift's "Fatal error" message and a stack trace with no line numbers, because the build has no debug information.

## Features

The runner's `features-list` branch, https://github.com/iHiD/swift-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `structured-errors` branch, https://github.com/iHiD/swift-test-runner/pull/3, also announces `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` with the kind `compile` for each error swiftc prints, with the line, and `file`, `start_column` and `raw`.
- If a fatal error stops the program, the runner sends `@error_raised` with the kind `runtime` and the type `Fatal error`, then one `@error_frame_added` for each place in `main.swift` on the stack.
  The build keeps line tables, and the runner looks each address on the stack up with `addr2line`.

The line and the frames cover `main.swift` only.
