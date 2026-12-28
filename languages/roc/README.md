# Roc

Roc runs inside its test runner's image, `worlds/roc-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/roc-test-runner.
`bin/build-program.sh` builds `main.roc` once with Roc 0.1.0's `dev` backend, in about 0.7 seconds, and leaves the program in the folder as `program`.
`bin/run-program.sh` runs that program for each scenario, in about 0.03 seconds.
The compiler's warnings come back at the start of each scenario's error output.

## The platform

Roc is a pure language, and every effect comes from a platform.
The image holds the basic-cli platform, version 0.28.1, and a run has no network.
So a program's first line names basic-cli at that exact URL, with the shorthand `pf`, as the starter does.
The interop layer imports `pf.Cmd`, `pf.Env`, `pf.File`, `pf.OsStr`, `pf.Path` and `pf.System`, so another shorthand or another platform will not compile.
A program can import basic-cli's modules, such as `pf.Stdout`, and the packages that the test runner's `dependencies/packages.roc` lists, at the URLs given there.

A program imports the world's module, such as `import Maze`, and its entry point is `main! = |_args| { ... }`, which ends with `Ok({})`.
Each of a world's functions is an effectful function with the world's own name and a `!`, such as `Maze.move!()` and `Maze.can_move!()`.
A function that returns a boolean returns `Bool`, a number is an `I64`, and a function with nothing to return gives `{}`.

Roc warns about a `while True` loop that has no `break` or `return`, because it can't see that a world call ends the run.
The program still runs.
The examples loop by having `main!` call itself, which gives no warning.

## How a call finds its line

Roc gives a function no way to learn the line it was called from.
So each of a world's functions has a twin that takes the line first, such as `move_at!(line)`.
The build script first runs `roc check` on the code as the student wrote it, so every error and warning shows the student's own text.
Then it copies the folder's `.roc` files to `build/`, runs `files/preprocess.awk` over the copy, and builds that.
The awk script rewrites `Maze.move!()` on line 7 of `main.roc` into `Maze.move_at!(7)`.

It also rewrites these:

- `M.move!()` after `import Maze as M`.
- A function that is named and not called, as in `step! = Maze.move!`.
  It becomes `(|| Maze.move_at!(7))`, so every call through `step!` reports the line of the `=`.

It reads the code as text and not as Roc, which has these costs:

- A call inside a string's `${...}` is left alone, and reports line 0.
- Only `main.roc` is rewritten, so a call from another module of the student's reports line 0.
- The plain `Maze.move!()` still exists, and a student who builds the folder by hand, without the awk script, gets line 0 for every call.

## Running and stopping

A Roc program has nowhere to keep an open file between two calls.
So `Interop.exec!` opens both pipes for each call, which relies on the engine holding both pipes open for the whole run.
It sends no `program_started` line, because it can't tell the first call from the others.

basic-cli has no function that exits the program.
`Interop.exec!` stops the program by replacing it, through `Cmd.exec!`, with `/usr/bin/true` when the scenario is complete and with `/usr/bin/false` after an error.
The student's code can't catch that, and nothing after the call runs.
basic-cli writes to stdout without a buffer, so nothing printed before the call is lost.
On Windows the interop layer can't stop a program, and it crashes.

A compile error has the form `main.roc:7:3` after a `✗`, and `error_line` in `config.json` reads the line from the first error, not from a warning before it.
A `crash`, or an error returned from `main!`, prints no line.
`error_line` also matches the text of those two with no line number, so the engine marks no line for them.
Without that, the engine would mark the line of the first compiler warning.

## The image

The fork's own Dockerfile downloads the x86-64 release of Roc, and `tar` fails on it under emulation on an ARM Mac.
The image here is a native ARM image, built in two steps from a copy of the Dockerfile that names the ARM release (`roc-linux_arm64-0.1.0.tar.gz`, SHA-256 `635c38a0128fdc77cfe4f225ecd2e213e24f04fe65e3ccbafea5ca20e041d01f`):

1. Build the copy up to the line before `bin/download-dependencies.sh`, start a container from it, and run `bin/download-dependencies.sh` there.
   Docker Desktop ends a container's `/etc/resolv.conf` with a space and no new line, and Roc 0.1.0 then fails every download.
   Writing the file again with only its `nameserver` line fixes that, and it can be done in a running container but not in a `docker build`.
2. Save that container as `worlds/roc-test-runner-base` with `docker commit`, and build `worlds/roc-test-runner` from a Dockerfile with `FROM worlds/roc-test-runner-base`, `COPY . .` and the same `ENTRYPOINT`.

The x86-64 image has not been built with the scripts.

## Features

The runner's `features-list` branch, https://github.com/iHiD/roc-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/roc-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- After the world's `preprocess.awk`, `bin/build-program.sh` puts a `dbg` line call in front of each statement of its copy of `main.roc`.
  Roc needs no separator between two statements on one line, so no line moves.
- The program sends `@line_started` as each statement of a function starts, and as a one-line `match` branch or one-line function runs.
  `while` and `else if` conditions send no line of their own.
- It sends `@variable_changed` for each name set by a statement or a pattern, each parameter and each `for` loop name, shown by `Str.inspect`, so a number with no type shows as `2.0`.
- `dbg` works in pure functions, so a helper's lines come in the order they run.
  A function that calls itself in last position still compiles to a loop.
- Top-level values aren't traced, because Roc works them out while it compiles.
- basic-cli prints each `dbg` to the error output, so the traced program sends its world calls there too, and the runner's relay passes everything to the calls pipe in order.
- After 10,000 lines the relay sends `@lines_stopped`.
- If the traced copy doesn't compile, the build tries once more without the lines the compiler names, then builds without tracing, and `@launched` leaves out `programs.executed_lines`.

The runner's `structured-errors` branch, https://github.com/iHiD/roc-test-runner/pull/4, sits on `features-list` and adds `programs.structured_errors`.

- A compile error is sent with its report's title as the type, its first paragraph as the message, and the columns from the report.
  If `roc fmt --check` can't parse the file, only the first error is sent, with the kind `syntax`.
- A `crash`, a failed check such as an integer overflow, an error returned from `main!`, and a stack overflow are sent as runtime errors.
  Roc gives them no line, so they get the last line that started if the program is traced, and no line otherwise.
  No frames are sent.

The runner's `stdout-per-line` branch, https://github.com/iHiD/roc-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.

- The build swaps `import pf.Stdout` for the runner's `WorldsStdout` module, whose `line!`, `write!` and `write_bytes!` send `@stdout_written` and then print.
- The world's `preprocess.awk` gives each print its line, as it does for the world's functions.
