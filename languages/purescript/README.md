# PureScript

PureScript runs inside its test runner's image, `worlds/purescript-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/purescript-test-runner.
`bin/build-program.sh` compiles the folder once with `purs`, in about 0.7 seconds, and leaves the JavaScript in the folder as `build/output/Main/index.js`.
`bin/run-program.sh` runs its `main` with `node --enable-source-maps` for each scenario, in about 0.05 seconds.
The image has PureScript 0.15.15 and Node 26.

The folder holds `Main.purs`, the world's module, `Interop.purs`, `Interop.js` and `preprocess.mjs`, with no Spago project around them.
The build uses the packages that the test runner's image holds pre-compiled, which are the ones an exercise on the PureScript track can use and the packages they depend on, such as `arrays`, `foldable-traversable`, `strings` and `tailrec`.
Only the program's own modules are compiled, which is why the build is short.

## What a program looks like

A program is a module named `Main` with `main :: Effect Unit`.
It starts with `import Maze`, with the world's name in place of `Maze`.
Each of a world's functions is an `Effect` with a camelCase name, such as `turnLeft :: Effect Unit` and `canMove :: Effect Boolean`, so a program uses them in `do` notation.
A function that returns a boolean keeps its name.

A program that defines its own `move` at the top level replaces the world's function without an error.
PureScript only warns that the definition hides the import, and the build script leaves warnings out.

A loop can be a `do` block that ends with its own name, or `forever` from `Control.Monad.Rec.Class`.
A definition that names itself outside a `do` block or a function, such as `loop = move *> loop`, will not compile.

## How a call finds its line

PureScript gives a function no way to learn the line it was named on.
The JavaScript stack doesn't have it either: the compiler's source maps name the line a function or a `do` block starts on, and have no entry for each statement inside it.
So the build script builds twice.
The first build is of the code as the student wrote it, so every error shows the student's own text.
Then the script runs `files/preprocess.mjs` over its copy of the code and builds again.
`preprocess.mjs` rewrites `move` on line 7 into `(InteropAt.at 7 move)`, and `Interop.at` gives the line to the next call that the function makes.

The first build writes `corefn.json`, which has the position of every name in `Main.purs` and the module each one comes from.
`preprocess.mjs` reads the positions from it, so it rewrites a world's functions and nothing else: `M.move` after `import Maze as M` is rewritten, and a parameter or a `let` variable named `move` is left alone.

The line is where the function is named, and that isn't always where it runs.
In `walk steps = for_ (1 .. steps) \_ -> move`, every move reports the line of that definition.

The rewrite has three limits:

- Its `import Interop as InteropAt` takes the place of an empty line next to the imports, so that no line of the code moves.
  A file with no empty line there is built as it was written.
- If the rewritten copy doesn't compile, as with a record pun such as `{ move }`, the build script builds the code as it was written again.
- Only `Main.purs` is rewritten.

A program built as it was written reads the line from the JavaScript stack, which is the line its function or `do` block starts on.
A student who builds the folder by hand, without the script, gets that line too.

## Running and stopping

Node loads `Interop.js` when the program starts, so the interop layer opens the pipes and sends `program_started` before `main` runs.

`Interop.exec` stops the program with Node's `process.exit`, which PureScript code can't catch.
Everything the program printed before the stop is kept.

## Errors and output

- The build script prints a compile error as `Error at Main.purs:7:3`, followed by the compiler's message, and the engine marks its line.
- The build script leaves the compiler's warnings out.
  PureScript warns about every program that has two open imports, such as `import Prelude` and `import Maze`, and the track's test runs leave warnings out too.
- If a program throws at run time, the error output is Node's stack with `Main.purs` lines, and the engine marks the first one.
  That line is where the function or `do` block starts, so it can be a few lines above the line that threw.
- `log` from `Effect.Console` prints, and the output arrives as one block at the end.

## Features

The runner's `features-list` branch, https://github.com/iHiD/purescript-test-runner/pull/2, sends `@launched` before the program starts, with `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/purescript-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- After the build above, `bin/build-program.sh` adds tracer calls to its copy of `Main.purs` and builds it again.
  It finds each statement, binding and function body from `corefn.json`, and inserts the calls into existing lines, so world calls and errors keep their lines.
- The program sends `@line_started` as each do statement, function, lambda, `case` branch, `if` branch and guard starts.
  A body on the same line as the code around it doesn't send its line again.
- It sends `@variable_changed` for each parameter, name bound by a pattern, `let` and `where` value and `x <- action`, shown much as `show` shows it, such as `(Just 3)` or `{ x: 1 }`.
  Functions aren't sent, and a `Ref` is sent again whenever its value changes.
- A function that calls itself in last position still compiles to a loop, so deep tail recursion is safe.
- Code that runs as the module loads, such as top-level values and `let` statements at the start of `main`, isn't traced.
- After 10,000 lines the program sends `@lines_stopped` and stops tracing.
- If the traced copy doesn't compile, the build tries once more without the lines the compiler names, and then builds without tracing, and `@launched` leaves out `programs.executed_lines`.

The runner's `structured-errors` branch, https://github.com/iHiD/purescript-test-runner/pull/5, sits on `features-list` and adds `programs.structured_errors`.

- If the code doesn't compile, `bin/compile-errors.mjs` sends one `@error_raised` for each error in the compiler's JSON, with the line, `file`, `start_column`, `end_line`, `end_column` and `raw`.
  The type is the compiler's error code, such as `TypesDoNotUnify`.
  `ErrorParsingModule` gives the kind `syntax`, and only that first error is sent. Any other code gives `compile`.
- If the program throws, it sends `@error_raised` with the kind `runtime`, the JavaScript error's name and message, and the line of the first `Main.purs` frame on the source-mapped stack.
  Then it sends one `@error_frame_added` for each `Main.purs` frame, named by the top-level declaration that holds its line.
  The source maps name the line that a function or a `do` block starts on, which can be a line or two above the statement that threw.

The runner's `stdout-per-line` branch, https://github.com/iHiD/purescript-test-runner/pull/4, sits on `features-list` and adds `programs.stdout_per_line`.

- The build wraps each `log`, `logShow`, `info`, `infoShow`, `debug` and `debugShow` from `Effect.Console` or `Effect.Class.Console` with the line that names it, as `preprocess.mjs` does for a world's functions.
- The runner sends each print as `@stdout_written` in place of the output, so prints arrive in order with the world calls.
  A print inside a helper function has the helper's line.
