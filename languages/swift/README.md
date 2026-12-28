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

The runner's `executed-lines` branch, https://github.com/iHiD/swift-test-runner/pull/5, announces `programs.executed_lines`.

- `bin/build-program.sh` builds the code as it is, then builds it again from a copy of `main.swift` that a SwiftSyntax tool in the image has rewritten, with a call before each statement on the statement's own line.
- The program sends `@line_started` before each line of `main.swift`, and `@variable_changed` for each variable a line declared, assigned or bound with `if let`.
  A method call such as `names.append(x)` or an argument such as `&x` sends the variable if its value changed.
- A function's parameters are sent on the line of its `func`.
  A `while` or `repeat` line is sent each time it checks its condition, and a `for` line each time the loop goes round.
- Values are text, as `String(describing:)` gives them, with a string as `"bob"`, an optional as its value or `nil`, and an instance of a class with its properties.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `stdout-per-line` branch, https://github.com/iHiD/swift-test-runner/pull/4, announces `programs.stdout_per_line`.

- The second build adds a file with `print` and `debugPrint` functions that take `line: Int = #line`, so they take the place of the standard library's.
- Each print is sent as `@stdout_written` with its line, in place of the output.
  For a call over several lines, Swift gives the line where the call starts.

Only `main.swift` is traced.
If the second build fails, the runner runs the student's code as it is, and leaves those features out of `@launched`.
Under emulation on an Apple Silicon Mac, the second build adds about 2 seconds to the build.
