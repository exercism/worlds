# COBOL

COBOL runs inside its test runner's image, `worlds/cobol-test-runner`, which has GnuCOBOL 3.2.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/cobol-test-runner.
`bin/build-program.sh` builds `main.cob`, every other `.cob` file and every `.c` file in the folder once with `cobc -x -debug -ffold-call=upper`, in about 0.14 seconds, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario, in about 0.01 seconds.

## What the student writes

A program is `main.cob`, in fixed format, as on the COBOL track.
Each of a world's functions is a COBOL program in the world's library, such as `maze.cob`, and the student calls it with `CALL "MOVE"`.
A name is written in capitals with hyphens, such as `TURN-LEFT`.
The build folds the name in every `CALL` to capitals, so `CALL "move"` reaches the same program.
Without that, `CALL "move"` would reach the `move` function of the curses library, which GnuCOBOL loads, and the world would never hear of it.

A function that says yes or no gives 1 or 0 through `RETURNING`, as in `CALL "CAN-MOVE" RETURNING WS-FREE`.
A number comes back the same way.
With `RETURNING`, the call leaves the program's `RETURN-CODE` alone.
Without `RETURNING`, the answer goes into `RETURN-CODE`, and stays there until the next `CALL`.
A program that ends with a `RETURN-CODE` other than 0 counts as stopped with an error.

No function of the two worlds takes an argument or returns a string.
The library template has both, and they were tried by hand with a made-up world.
A number or a yes or no goes in as a `BINARY-LONG` item or as a literal `BY CONTENT`, a string goes in as a `PIC X` item, and a string comes back in the last item after `USING`.

A program that defines its own program named `MOVE` will not link, and the linker's error has no line.

## How a call finds its line

COBOL gives a program no way to learn the line it was called from.
GnuCOBOL's run time keeps the chain of running programs, and with `-debug` each one holds the line of its last statement.
So `EXEC-INTEROP` reads the line from the program that called the library's program.
That works for a call from any program in `main.cob`, and from a paragraph that the program performs.
A call that is written over two lines reports its first line.

## The interop layer

The interop layer is `interop.c`, in C, and `cobc` compiles it with the COBOL files.
It is in C for two reasons.
A COBOL line-sequential file refuses a record with a tab in it, and every call has tabs.
The chain of running programs can only be read from C.

A library program calls it as `CALL "EXEC-INTEROP"`.
`cobc` writes a hyphen in a program's name as two underscores, so the C function is `EXEC__INTEROP`.
It sends `program_started` before the COBOL program starts.
It stops the program with `cob_stop_run`, which closes the program's files and writes out what it displayed.
COBOL has no way for a program to catch that.

## Errors

A compile error has the form `main.cob:5: error:`, and the engine marks its line.
With `-debug`, a run-time error such as a subscript out of range has the form `libcob: main.cob:11: error:`, and the engine marks that line too.

## Features

The runner's `features-list` branch, https://github.com/iHiD/cobol-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The three feature branches below share one C file, `bin/worlds_trace.c`, which the build links into the program.
cobc's `-ftraceall` puts a call to libcob's `cob_trace_statement` before every statement, and `-fdump=WS,LS` writes a block into each program that lists its items.
The build passes `-D` renames to the C compiler, so those calls, and `DISPLAY`'s `cob_display`, reach the tracer in place of libcob.
GnuCOBOL and libcob are unchanged, but the renames depend on internal names in GnuCOBOL 3.2.
Only code in `main.cob` is traced.

The runner's `executed-lines` branch, https://github.com/iHiD/cobol-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- The program sends `@line_started` before each statement.
  Two statements in a row on one line, and the steps of a `PERFORM VARYING`, send the line once, and a statement after a `CALL` sends it again.
- It sends `@variable_changed` for each item that the statement before changed, in the form `DISPLAY` shows, such as `005` for `PIC 9(3)`.
  A table entry is named with its subscript, such as `WS-T(2)`.
- A nested program's items are traced too, and a change it makes through `USING` is sent on the `CALL` line after its lines.
- After 10,000 lines, it sends `@lines_stopped` and the program goes on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/cobol-test-runner/pull/4, sits on `executed-lines` and adds `programs.structured_errors`.

- A failed build sends `@error_raised` for each error in `main.cob`, with the kind `compile`, or only the first syntax error with the kind `syntax`.
  cobc gives no columns.
  A linker's error, such as a program named `MOVE` in `main.cob`, is sent with no line.
- A run-time error, such as a subscript out of range, sends `@error_raised` with its line, the exception's name (such as `EC-BOUND-SUBSCRIPT`) and libcob's message, then a frame for each running program in `main.cob`.
  A paragraph run by `PERFORM` has no frame of its own.

The runner's `stdout-per-line` branch, https://github.com/iHiD/cobol-test-runner/pull/5, sits on `executed-lines` and adds `programs.stdout_per_line`.
Each `DISPLAY` to stdout sends `@stdout_written` with its line and exactly the text `DISPLAY` prints, in place of stdout.
`DISPLAY ... UPON SYSERR` still goes to stderr.
