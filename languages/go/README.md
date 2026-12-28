# Go

Go runs inside its test runner's image, `worlds/go-test-runner`.
The runner's scripts are on the `all-features` branch of https://github.com/iHiD/go-test-runner.
`bin/build-program.sh` builds the student's code once with `go build` and leaves it in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario.

## Calling the world

Each world is a package of its own inside the student's module, named after the world as one lowercase word: `maze` or `spaceinvaders`.
The student imports it and calls its functions by their full names:

```go
package main

import "solution/maze"

func main() {
	maze.Move()
	maze.TurnLeft()
}
```

The folder holds the student's `main.go`, `go.mod`, and the world's folder with the generated library and the interop layer (`maze/maze.go` and `maze/interop.go`).
A student can write a function of their own named `move` or `Move`, and `maze.Move()` still calls the world.
If a student names something of their own `maze` at the top of the file, Go will refuse to compile it, because the name is taken by the import.

The interop layer sends the line of the code that called the world's function, whichever file of the student's that is in.

## Features

The runner's `structured-errors` branch, https://github.com/iHiD/go-test-runner/pull/2, announces `programs.stdout` and `programs.structured_errors`.

- If the code doesn't compile, `build-program.sh` sends one `@error_raised` for each error that `go build` reports, with the kind `syntax` or `compile`, the line, and `file`, `start_column` and `raw`.
- If the program panics, or Go stops it with a fatal error such as a deadlock, `run-program.sh` sends `@error_raised` with the kind `runtime` and the type `panic` or `fatal error`, then one `@error_frame_added` for each place in `main.go` that was running.
- If the engine stops the program for running too long, the runner sends `@error_raised` with the kind `timeout` and the line the program was on.

Go gives the start of an error and no end, so no error has `end_line` or `end_column`, and a panic has no column.
The line and the frames of a panic or a timeout cover `main.go` only.

The runner's `executed-lines` branch, https://github.com/iHiD/go-test-runner/pull/3, announces `programs.stdout` and `programs.executed_lines`.

- `build-program.sh` builds the code as it is, then builds it again from a copy of `main.go` with a call to the tracer before each statement, on the statement's own line.
- The program sends `@line_started` before each line of `main.go`, and `@variable_changed` for each local variable or parameter that a line changed.
- A `for` line is sent each time the loop goes round, with the change made by `i++` or by the next element of a `range`.
- Values are text: a string quoted as in Go, a slice as `[1, 2]`, a map as `{"a": 1}`, a struct as `Robot{X: 1}`, and a value with a `String` or `Error` method as that method's result.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

Only `main.go` is traced.

The runner's `stdout-per-line` branch, https://github.com/iHiD/go-test-runner/pull/4, sits on `executed-lines` and adds `programs.stdout_per_line`.

- The traced copy of `main.go` turns each `fmt.Print`, `Printf` and `Println` into an `Fprint` to a writer that knows the print's line, and does the same for an `Fprint` to `os.Stdout`.
- The program sends `@stdout_written` with the line of the print's statement, then writes the text to stdout as well, and the engine cuts it out of stdout.
- Prints are still sent after `@lines_stopped`.

Prints in other files, writes that bypass `fmt`'s print functions (such as `os.Stdout.WriteString`), and every print when the traced build fails reach stdout with no line.
