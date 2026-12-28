# Elm

Elm runs inside its test runner's image, `worlds/elm-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/elm-test-runner.
`bin/build-program.sh` builds the folder once with `elm make`, in about 1.1 seconds, and leaves the JavaScript in the folder as `build/main.js`.
`bin/run-program.sh` runs it with Node for each scenario, in about 0.6 seconds.
The image is amd64 only, so both times are from an emulated run on an Apple Silicon Mac, and 0.4 seconds of each scenario is Node starting.

The folder holds `Main.elm`, the world's module, `Interop.elm`, `ports.js` and `preprocess.js`, with no Elm project around them.
The build script makes a project in the folder's `build` folder, with a copy of the Elm files as its `src`.
A program can use the packages in the test runner's cache, which are the ones an exercise on the Elm track can use, such as `elm/core`, `elm/parser` and `elm/random`.

## What a program looks like

An Elm function can't do anything to the world outside it, so calling `move` can't move the character.
In Elm, a program describes what it wants done as a value, and the runtime does it.
`Cmd` and `Task` are the values Elm's own packages use for that.
A world's functions are values of the same kind, named `Action`:

```elm
move : Action ()
canMove : Action Bool
```

A program starts with `import Maze exposing (..)`, with the world's name in place of `Maze`.
Its `main` is `program` and the action to run.
Function names are camelCase, and a function that returns a boolean keeps its name.

```elm
main : Solution ()
main =
    program solution


solution : Action ()
solution =
    sequence
        [ move
        , move
        , turnLeft
        ]
```

The world's module has six ways to build an action from others.
`Task` has functions with the first four names, and its `sequence` gives a list of the values.

| Function | What the action it gives does |
|---|---|
| `sequence : List (Action ()) -> Action ()` | Runs each action in the list, in order. |
| `andThen : (a -> Action b) -> Action a -> Action b` | Runs an action, then the action made from its value. |
| `succeed : a -> Action a` | Calls nothing and gives the value. |
| `map : (a -> b) -> Action a -> Action b` | Runs an action and changes its value. |
| `repeat : Int -> Action a -> Action ()` | Runs an action a number of times. |
| `forever : Action a -> Action b` | Runs an action again and again, until the world stops the program. |

A program that asks the world a question uses `andThen` to act on the answer:

```elm
step : Action ()
step =
    canMove
        |> andThen
            (\free ->
                if free then
                    move

                else
                    turnLeft
            )
```

This costs the student more than the same program in a language with statements.
Elm has no `do` notation, so each answer the program reads adds an `andThen` and a function.
A student needs to be comfortable with `andThen` before they can solve a project with a question in it.
A project with no questions needs only `sequence` and `repeat`.

An action can refer to itself inside a function, as `walk` does in `move |> andThen (\_ -> walk)`.
A definition such as `loop = sequence [ move, loop ]` refers to itself outside any function, and Elm's compiler refuses it.
`forever` is the way to write that loop.

## How a call reaches the engine

`Interop.elm` is a port module.
`program` makes a `Platform.worker` program, which holds the action that is waiting for a reply.
For each call it sends the name, the line and the arguments through the `interopCall` port, and the reply comes back through the `interopReply` port.
`ports.js` is the JavaScript side of the two ports.
It opens the pipes, writes each call and reads its reply with Node's `fs` module.
The test runner's `bin/run-program.js` starts the Elm program and passes it to `ports.js`.

Elm drops a command sent from `init`, because no JavaScript is listening yet.
So `ports.js` sends `program_started` itself, and the first action runs when that reply arrives.

`ports.js` stops the program with Node's `process.exit`, which Elm code can't catch.

## How a call finds its line

Elm gives a function no way to learn the line it was named on.
So each of a world's functions has a twin that takes the line, such as `moveAt : Int -> Action ()`.
The build script first builds the code as the student wrote it, so every error shows the student's own text.
Then it runs `preprocess.js` over its copy of the code and builds again.
The script rewrites `move` on line 7 into `(Maze.moveAt 7)`.

The line is where the function is named, and that isn't always where it runs.
In `walk steps = repeat steps move`, every move reports the line of that definition.

The script follows a file's imports, so it also rewrites `M.move` after `import Maze as M`, and `move` after `import Maze exposing (move)`.
It leaves a name alone if the file defines it at the top level, because that name is the student's own.

It reads the code as text and not as Elm, which has two costs:

- After `import Maze exposing (..)`, a function's argument or a `let` variable named `move` is rewritten too, and the second build can fail with an error that shows the rewritten text.
- The plain `move` still exists, and reports line 0.
  A student who builds the folder by hand, without the script, gets that one.

## Printing and errors

`Debug.log` is the only way an Elm program can print, and it works, because the build doesn't use `--optimize`.
Elm builds an action before the runtime runs it, so a `Debug.log` around an action prints when the action is built.
A `Debug.log` inside a function given to `andThen` prints when that step runs.

A compile error names its line as `27|` under a heading that ends in `Main.elm`, and `error_line` in `config.json` reads that form.
If an error covers several lines, the engine marks the first.
Elm programs have few errors at run time.
`Debug.todo` prints its module and line, as in "TODO in module Main on line 27", and the engine marks that line.
The message has Node's stack trace of the built JavaScript after it.

## Features

The runner's `features-list` branch, https://github.com/iHiD/elm-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

The runner's `executed-lines` branch, https://github.com/iHiD/elm-test-runner/pull/3, sits on `features-list` and adds `programs.executed_lines`.

- `bin/build-program.sh` builds the code as it is, then builds a copy of `Main.elm` with tracer calls, written by a tool that parses the code with `stil4m/elm-syntax`.
  Every line and column of the student's code stays where it was, so world calls and errors keep their lines.
- The program sends `@line_started` as each function, lambda, `if` branch, `case` branch and `let` body starts.
  A body on the same line as the code around it doesn't send its line again.
- It sends `@variable_changed` for each parameter, lambda argument, name bound by a pattern and `let` value, with Elm's own text of the value, such as `True`, `"hi"` or `Just 3`.
  Functions and actions aren't sent.
- Top-level values with no arguments run as the program loads, before it starts, and their lines are left out.
  So a program that is only `sequence [ move, walk 2, turnLeft ]` reports its calls and no lines, and the lines come from functions and lambdas that run after a reply.
- Elm still turns a function that calls itself into a loop, so deep tail recursion is safe.
- After 10,000 lines the program sends `@lines_stopped`.
- If the traced copy doesn't build, the program is built without the tracer calls, and the run's `@launched` leaves out `programs.executed_lines`.

The runner's `structured-errors` branch, https://github.com/iHiD/elm-test-runner/pull/4, sits on `features-list` and adds `programs.structured_errors`.

- If the code doesn't compile, the build sends one `@error_raised` for each error in `elm make --report=json`, with the line, `file`, `start_column`, `end_line`, `end_column` and `raw`.
  The type is the compiler's title, such as `TYPE MISMATCH`.
  A title from the compiler's parser, such as `UNFINISHED LIST`, gives the kind `syntax`, and any other gives `compile`.
- If the program throws, the runner sends `@error_raised` with the kind `runtime`, then one `@error_frame_added` for each `Main.elm` function on the JavaScript stack, at the line that defines it.
  `Debug.todo` has the type `Debug.todo` and the line it names.
  `modBy 0` and a stack overflow have the JavaScript error's type and message.

The runner's `stdout-per-line` branch, https://github.com/iHiD/elm-test-runner/pull/5, sits on `features-list` and adds `programs.stdout_per_line`.

- The build rewrites each `Debug.log` in its copy of `Main.elm` so that it prints its line, and the runner sends that print as `@stdout_written` in place of the output.
  It follows the imports, so `D.log` and an exposed `log` are caught too.
- A print from a value built as the program loads comes before `program_started`.
