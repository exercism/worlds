# Go

Go runs inside its test runner's image, `worlds/go-test-runner`.
The runner's scripts are on the `structured-errors` branch of https://github.com/iHiD/go-test-runner.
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

The runner announces `programs.stdout` and `programs.structured_errors`.
It sends no `@line_started`, so the record has one entry for each call to the world.

- If the code doesn't compile, `build-program.sh` sends one `@error_raised` for each error that `go build` reports, with the kind `syntax` or `compile`, the line, and `file`, `start_column` and `raw`.
- If the program panics, or Go stops it with a fatal error such as a deadlock, `run-program.sh` sends `@error_raised` with the kind `runtime` and the type `panic` or `fatal error`, then one `@error_frame_added` for each place in `main.go` that was running.
- If the engine stops the program for running too long, the runner sends `@error_raised` with the kind `timeout` and the line the program was on.

Go gives the start of an error and no end, so no error has `end_line` or `end_column`, and a panic has no column.
The line and the frames of a panic or a timeout cover `main.go` only.
