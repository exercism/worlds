# YAMLScript

YAMLScript runs inside its test runner's image, `worlds/yamlscript-test-runner`, which runs programs with `ys` 0.1.96.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/yamlscript-test-runner.
`bin/build-program.sh` compiles `main.ys` once with `ys --compile`, which runs none of it, and leaves the files to run in `.build` inside the folder.
It takes about 0.15 seconds.
`bin/run-program.sh` runs `.build/main.ys` for each scenario, in about 0.05 seconds.
`ys` compiles the file again each time it runs it, in a few milliseconds, so the build's use is that a compile error is found once, before any scenario runs.

The programs need `ys` 0.1.96.
The image also holds 0.1.80 and 0.1.81 for older exercises, and neither reads the `!YS-v0` tag or the `!clj` tag in `interop.ys`.
The runner's `ys-0` picks the version from `YS_VERSION`, which the image sets to 0.1.96.

## What a program looks like

A program is `main.ys`, and its lines run from the top.
It starts with `!YS-v0`, then loads the world's file with `load: 'maze.ys'`.
The world's functions are then ordinary functions in the program's own namespace.
Names use hyphens, so `turn_left` is `turn-left`.
A function that returns a boolean ends in `?` and loses a leading `is-`, so `is_alien_above` is `alien-above?`.

A call on a line of its own is a key with no value, such as `move:`.
Inside an expression it is `move()`, as in `when can-move?(): move()`.
`move():` on a line of its own makes the call and then calls what it returned, which is `nil`, so the program stops with a Java stack trace after the call.
`_` is a placeholder in YS, so a loop that ignores its counter is `dotimes [_ steps]:`, with the brackets.

If a program defines its own `move` after the `load`, YS uses that one and the world's is silently replaced.

## How a call finds its line

`ys` compiles a program to Clojure and runs that, and the Clojure has none of the YAML's line numbers.
A function has no way to learn the line it was called from, and a run-time error names no line.
So each of a world's functions has a twin that takes the line, such as `move-at` and `can-move-at?`.
The build script runs `files/preprocess.ys` over `main.ys`, which rewrites `move` on line 7 into `move-at-7`.
It also writes a copy of the world's file with a line at the end for each name it used, such as `move-at-7 =: partial(move-at 7)`.
Both copies go in `.build`, with a copy of the folder's other `.ys` files, and `load` reads a file from the folder of the file that loads it.
Every line keeps its number.

`preprocess.ys` reads the names of the twins from the files that `main.ys` loads.
It leaves comments, strings, keywords and the text of a block scalar alone.
It reads the code as text and not as YS, which has these costs:

- A call reports the line its name is written on.
  After `defn walk(): move()` on line 5, every `walk:` reports line 5.
- A world's name used as a value is rewritten too, so `each f [move turn-left]: f()` on line 9 reports line 9 for each call.
- A name inside a string that runs over more than one line, or inside a data-mode value (`::`), is rewritten as if it were code.
- If `main.ys` defines a name that a world's function has, with `defn` or `=:`, no use of that name is rewritten.
- If the rewritten file doesn't compile, the build keeps the program as the student wrote it, and every call reports line 0.
- Only `main.ys` is rewritten, so a call from another file that the student loads reports line 0.
- The plain `move` still exists, and reports line 0.
  A student who runs `ys main.ys` by hand gets that one.

## Running and stopping

`interop.ys` opens the two pipes when it is loaded, and sends `program_started`.
The interop function is `interop/exec`.
YS has no syntax for calling a method of a Java object, and `ys` refuses the methods of a reader or a writer, so the body of `exec` is Clojure in a `!clj` block.
It binds `*out*` and `*in*` to the pipes for the length of one call, and uses `println` and `read-line`.
It stops the program with `System/exit`, which a `try` in the student's code can't catch.
`ys` 0.1.96 has no `future` and no other way to start a thread, so calls arrive one at a time.

## Errors

A YAML syntax error has the form `Compile error: while scanning a quoted scalar`, followed by ` in reader, line 10, column 12:` and the line.
YAML often prints two places, where the thing it was reading started and where it gave up.
`error_line` in `config.json` takes the second place after `while parsing` and the first place otherwise, which is the nearer of the two to the mistake in the cases tried.
An unclosed single quote is still marked one line late.
A compile error from YS itself, such as `Compile error: Invalid symbol: '!can-move?'`, names no line, so the engine marks none.
A run-time error, such as `Error: Divide by zero` or `Error: Could not resolve symbol: moev`, names no line either.
A misspelt name is found when its line runs.
An error from a world's rules, such as walking into a wall, has its line.

The playground's editor colours a keyword inside a hyphenated name, such as the `when` in `when-not`.

## Features

The runner's `features-list` branch, https://github.com/iHiD/yamlscript-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

`ys` compiles YS to Clojure with none of the YAML's lines, so each of the three feature branches below runs `bin/layout.clj` in the build.
It writes `.build/main.clj`, the program's Clojure with each statement on its own line of `main.ys`, and the run starts that file with `ys -C`.
To find each statement's form, it compiles `main.ys` with a marker above each line that starts a statement, and keeps the markers that land in a body without changing the program.
Lines are per statement, so the branches of a `cond` have the `cond`'s line.
If the program can't be laid out, it runs as before.

The runner's `executed-lines` branch, https://github.com/iHiD/yamlscript-test-runner/pull/3, announces `programs.executed_lines`.

- Before each statement, the program sends `@line_started`.
  The library's `load:` line sends none, so the first line event comes after `program_started`.
- After each `def` or `let` binding, which is what `=:` compiles to, it sends `@variable_changed`.
  A function sends its parameters with its own line when it is called, and a loop sends the values it binds on each turn.
- A statement that changes an atom with `swap!` or `reset!` sends the atom, as `atom(1)`.
- After 10,000 lines it sends `@lines_stopped`.

The runner's `structured-errors` branch, https://github.com/iHiD/yamlscript-test-runner/pull/4, announces `programs.structured_errors`.

- A YAML error in the build is sent with the kind `syntax`, its line and its column.
  An error from the YS compiler, such as `Invalid 'if' form`, is sent with the kind `compile` and the line of the first top-level statement that gives it.
- The run starts `ys` with `-S`, and `bin/errors.pl` turns the call stack it prints into `@error_raised` of the kind `runtime`, with its line, and an `@error_frame_added` for each function that was running.
  It prints the error as plain `ys` does.
- An unknown name, such as `Could not resolve symbol: moev`, is sent with the kind `compile` and its statement's line when that statement runs.
- The arm64 Linux build of `ys` 0.1.96 prints the Java exception and no call stack, so in an arm64 image a run-time error has its class as its type, and no line.
  The amd64 build has the lines.

The runner's `stdout-per-line` branch, https://github.com/iHiD/yamlscript-test-runner/pull/5, announces `programs.stdout_per_line`.

- Each call to `say`, `print`, `out` or `pp` becomes a call that sends `@stdout_written` with its statement's line, then prints the same text.
- The print still reaches stdout, and the engine removes the text that an event has already sent.
