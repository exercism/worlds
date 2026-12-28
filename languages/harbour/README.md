# Harbour

Harbour runs inside its test runner's image, `worlds/harbour-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/harbour-test-runner.
`bin/build-program.sh` compiles `main.prg`, the interop layer and the world's library into one portable object, `program.hrb`, with `harbour -gh`.
`bin/run-program.sh` runs it with `hbrun`.
Neither script needs a C compiler.
The build takes about 0.01 seconds in the image and a scenario takes about 0.01 seconds.

## The test runner is a template

Exercism's Harbour test runner is still the template that every new test runner starts from.
Its `bin/run.sh` runs `false` in place of the tests, its Dockerfile installs no Harbour, and the track's `config.json` has `"test_runner": false`.
So the fork's Dockerfile builds an image that can't run the two scripts.
The image used here is built from a local Dockerfile, in "Building the image" below, which builds Harbour 3.2 from source and adds it to the runner's image.
The fork's branch leaves the Dockerfile and `bin/run.sh` unchanged.

## Writing a program

A program is `main.prg`.
It needs no `#include` and no `request` for the world's library, because the build compiles every `.prg` file in the folder together.
The program starts at the first procedure in `main.prg`, which the starter names `Main`.
Statements at the top of the file, before any procedure, also work.

A world's functions have Pascal-case names, as the track's exercises do: `Move()`, `TurnLeft()`, `CanMove()`.
Harbour ignores case in names, so `move()` and `turnleft()` are the same functions.
`turn_left()` is a different name, and no function has it.
A function that says yes or no returns `.T.` or `.F.`.

- If a program defines its own `Move`, the build fails with "Redefinition of procedure or function 'MOVE'".
  On the `run-program` branch the error names a line of `maze.prg`, so the engine marks no line of the student's code.
  The `executed-lines` branch names the line in `main.prg`.
- On the `run-program` branch, a call to a function that doesn't exist, such as `Mvoe()`, is found when `hbrun` loads the program.
  No line of the program runs, and the error names the function and has no line.
  The `executed-lines` branch reports it on its line when that line runs.
- `?` prints a new line before its text, as it does in every Harbour program, so the output starts with an empty line.

## How a call finds its line

Each library function passes `ProcLine(1)` to `ExecInterop`, which is the line of the code that called the function.
A call in a statement that covers several lines with `;` is reported on the statement's last line.

## Running and stopping

The interop layer sends `program_started` from an `init procedure`, before the first line of the program runs.
It stops the program with `quit`, after setting the exit code with `ErrorLevel`.
A `begin sequence` with `recover` doesn't catch the stop.
An `always` block and an `exit procedure` in the student's code still run after it.
A call to a world's function from one of them is ignored.

A compile error has the form `main.prg(4) Error E0020`, and the engine marks that line.
A run-time error prints `Called from MAIN(6)` for each procedure on the stack, with a line of 0 for Harbour's own functions.
`error_line` in `config.json` takes the first one with a line above 0.
Harbour prints a run-time error's message on stdout as well as stderr, so it appears in the output twice.

## Building the image

Build Harbour and the image with this Dockerfile, using a checkout of the fork's `run-program` branch as the build's folder:

```
FROM alpine:3.18 AS harbour
RUN apk add --no-cache build-base git linux-headers
RUN git clone --depth 1 https://github.com/harbour/core.git /src
WORKDIR /src
RUN make -j2 install HB_BUILD_CONTRIB_DYN=no HB_INSTALL_PREFIX=/opt/harbour HB_BUILD_CONTRIBS="hbrun hbct hbexpat hbmemio hbmzip hbnetio hbunix"

FROM alpine:3.18
RUN apk add --no-cache jq coreutils
COPY --from=harbour /opt/harbour/bin/harbour /opt/harbour/bin/hbrun /usr/local/bin/
COPY --from=harbour /opt/harbour/include/harbour /usr/local/include/harbour
WORKDIR /opt/test-runner
COPY . .
ENTRYPOINT ["/opt/test-runner/bin/run.sh"]
```

```
docker build -t worlds/harbour-test-runner -f <path to that Dockerfile> <path to the test runner's checkout>
```

The build of Harbour takes about two minutes, and the image is about 20 MB.
`HB_BUILD_CONTRIB_DYN=no` links `hbrun`'s extensions into it.
Without it, `hbrun` looks for them as shared libraries on every run and prints a warning for each one.
The source is the head of Harbour's default branch, with no version pinned.

## Features

The runner's `features-list` branch, https://github.com/iHiD/harbour-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/harbour-test-runner/pull/3, announces `programs.executed_lines`.
The other two feature branches sit on it, because they are hooks loaded by its launcher.

- `bin/build-program.sh` first compiles every file together with `-s`, as a check, with `main.prg` last.
  So a program that defines its own `Move` fails with "Redefinition of procedure or function 'MOVE'" on its line in `main.prg`, and the engine marks that line.
- It then compiles `main.prg` on its own with `-b` into `main.hrb`, the other files into `lib.hrb`, and the runner's launcher and hooks.
- `bin/run-program.sh` runs `hbrun --hb:debug launcher.hrb`.
  The launcher loads each hook, then `lib.hrb`, then `main.hrb` with lazy binding, and runs `main.hrb`.
- A hook replaces `__dbgEntry`, which `hbrun`'s debugger calls before each line of `main.hrb`.
  It sends `@line_started`, and `@variable_changed` for each local variable that changed since the line before.
- A function's parameters are sent on its first line.
  A change made by a called function's result is sent with the line that called it, after the function's lines.
- Values are written as `hb_ValToExp()` writes them: `6`, `"abc"`, `.T.`, `{5, 6}`.
  Names keep the spelling of their first use in `main.prg`, though the debugger gives them in capitals.
- A `for` line is sent each time the loop goes round, and the `next` line never.
- A change made on the last line of a `procedure` with no `return` isn't sent.
- After 10,000 lines the hook sends `@lines_stopped` and turns the debugger's calls off.

With lazy binding, a call to a function that doesn't exist, such as `Mvoe()`, fails when its line runs, with "Undefined function: MVOE" and that line.

The runner's `structured-errors` branch, https://github.com/iHiD/harbour-test-runner/pull/4, announces `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` for each error line, with the line, the code (such as `E0020`), the message, `file` and `raw`.
  The compiler gives no column.
  An error about the program's structure, such as `E0020`, `E0030` or an `ENDIF` with no `IF`, is of the kind `syntax`, and only the first of those is sent.
  The rest are of the kind `compile`.
- A hook sets the error block.
  On a run-time error it sends `@error_raised` of the kind `runtime` with the line, the type (such as `BASE/1081`) and the message, then one `@error_frame_added` for each frame in `main.prg`.
  It writes the error to stderr as Harbour's handler does, so the message no longer appears on stdout as well.

The runner's `stdout-per-line` branch, https://github.com/iHiD/harbour-test-runner/pull/5, announces `programs.stdout_per_line`.

- A hook replaces `QOut`, `QQOut` and `OutStd`, so `?` and `??` send their text as `@stdout_written` with the line of `main.prg` that called them, in place of printing it.
- A print from the world's library is sent with no line.
  `DevOut()` and `@ ... SAY` still write to stdout.
