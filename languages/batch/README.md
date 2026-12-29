# Batch

Batch runs inside its test runner's image, `worlds/batch-test-runner`.
The runner's script is on the `run-program` branch of https://github.com/iHiD/batch-test-runner.
The image is Alpine Linux with Wine 11, and `bin/run-program.sh` runs `wine cmd /c main.bat`.
Nothing is built, and the runner has no `bin/build-program.sh`.
A scenario takes about 0.3 seconds, plus about 14 milliseconds for each call, because Wine's `cmd` reads the library and the interop layer again for every call.
The six scenarios of `solve-any-maze` make 381 calls and take about 6 seconds.

A program starts with `call maze`, with the world's name in place of `maze`.
Each of the world's functions is then `call maze` and the function's name, such as `call maze move` and `call maze turn_left`.
A function that answers yes or no sets the error level to 0 for yes and 1 for no, so `call maze can_move` is followed by `if not errorlevel 1` or `&&`.
A function that returns a number or a string leaves it in `%INTEROP_REPLY%`.

## How a call gets its line

`cmd` gives a batch file no way to learn the line it was called from.
So the `call maze` at the start of the program makes a copy of `main.bat`, named `interop.main.bat`, and runs the copy.
In the copy, `call maze move` on line 7 is `call maze @7 move`.
When the copy ends, the program ends with the copy's exit code, so `cmd` never reads the rest of `main.bat` itself.

This has some effects on a student's program:

- Whatever comes before `call maze` runs twice, once in `main.bat` and once in the copy.
  The starter file has only `@echo off` there.
- A program with no `call maze` at its start still runs, and every call reports line 0.
- The copy changes the text `call maze ` and `call maze.bat `, in capitals or not, with one space between the words.
  A call written another way, such as `call "maze" move` or one with two spaces, reports line 0.
  The same text inside an `echo` is changed too.
- Only `main.bat` gets line numbers.
  A call in another batch file reports line 0.
- `%0` is `interop.main.bat` in the copy.
- A line of more than 1,023 characters is cut short in the copy.

## Pipes under Wine

Wine's `cmd` opens the two named pipes by their Linux paths, because its current drive is `Z:`, which is the root of the Linux file system.
`echo` ends a line with a carriage return and a line feed, and the engine wants only the line feed.
So the interop layer writes the call with `set /p`, which adds nothing, and then writes the line feed from the file `interop.lf`.
Wine's `cmd` prints `Invalid function.` each time it opens a pipe to write to it, and the interop layer sends that message to `nul`.

## Errors and stopping

`cmd` prints an error with no file name and no line number, such as `Mismatch in parentheses.`, so the engine marks no line for a syntax error or any other error of the program's own.
An error from the world, such as walking into a wall, has the line of its call.
`cmd` runs a batch file one line at a time with no check of the whole file first, so the lines before a syntax error still run.
A call to a function that the world doesn't have prints `Target to GOTO not found`, and the program carries on.

`exec_interop` stops the program with `exit`, which ends `cmd` from any depth of `call`.
Nothing in a batch file can catch it.
A program that ends without finishing the scenario ends with the error level of its last command.

## What Wine's `cmd` lacks

- `%PATH%` is empty in the image, so `findstr`, `find`, `sort` and `cmd` itself run only by their full paths, such as `C:\windows\system32\sort.exe`.
  `for /f` over a command's output needs `cmd`, so it doesn't work.
- Wine's `findstr` has no `/n`.

## Wine's start

Wine looks up the container's own name when it starts.
With no network that lookup takes five seconds, so `bin/run-program.sh` adds the name to `/etc/hosts`.
Wine's server stays for three seconds after the last program ends, and `bin/run-program.sh` stops it, so each scenario starts Wine again.
That start is about 0.2 seconds of each scenario.

## Features

The runner's `features-list` branch, https://github.com/iHiD/batch-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The three feature branches below need Wine's `cmd.exe` built from source with the runner's tracer in `worlds-cmd/`, so the image builds Wine 11.0's cmd in a first Docker stage and installs it as `/opt/worlds/cmd.exe`.
`bin/run-program.sh` runs the program with it, and the exercise tests keep Wine's own cmd.
The tracer is active only when `WORLDS_TRACE_FILE` is set, and traces only `interop.main.bat`, the copy of `main.bat` described above, which has the same lines.

The runner's `executed-lines` branch, https://github.com/iHiD/batch-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- The program sends `@line_started` before each command, `if` and `for`.
  A later command on the same line sends the line again only if a call came between them, so `for /l %%i in (1,1,2) do call maze move` sends its line twice.
- It sends `@variable_changed` for each environment variable that a line changed, before the next line starts or a call is made.
  The interop layer's `INTEROP_` variables, and variables set inside the world's library, are left out.
  A variable that a line removes sends nothing, and `endlocal` sends the values it brings back.
- Lines 1 and 2 (`@echo off` and `call maze`) run in the copy too, so they are the first two steps.
- After 10,000 lines the program sends `@lines_stopped` and carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/batch-test-runner/pull/4, sits on `executed-lines` and adds `programs.structured_errors`.

- Each error message that cmd writes to the original stderr is sent as `@error_raised`, with a type from the message, such as `CommandNotFound`, `LabelNotFound` or `DivideByZero`.
  A message that the program sends to `nul` sends nothing.
- Messages found while parsing, such as `Syntax error` and `Mismatch in parentheses.`, are of kind `syntax`, with the line being read, or the line where a block left open starts.
  The page keeps them out of the steps, although the lines before them have run.
- Every other error is of kind `runtime`, with the line that was running, and one `@error_frame_added` for each level of `main.bat`, innermost first, named after its `call :label`.
- cmd carries on after most errors, so one run can raise several.
  A call to a function that the world doesn't have raises `LabelNotFound` at the call's line.

The runner's `stdout-per-line` branch, https://github.com/iHiD/batch-test-runner/pull/5, sits on `executed-lines` and adds `programs.stdout_per_line`.

- Text that cmd writes to the original stdout is sent as `@stdout_written`, with the line that was running, in place of stdout.
  The `\r\n` at the end of an `echo` becomes `\n`.
- Text sent to a file or `nul`, and the output of other programs, is left alone.
