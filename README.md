# Exercism Projects

A project is an exercise that is written once and solved in any language.
The student's code calls a few functions, such as `move` and `turn_left`, and the run plays back as an animation.

This repo is an MVP.
It has two worlds (a maze and Space Invaders), two projects in each, and five languages: Ruby, Go, Bash, C# and F#.

## Running it

You need Go, and the toolchain of each language you want to run (Ruby, Go, Bash, and the .NET SDK for C# and F#).

```
go run ./tool serve
```

Then open http://localhost:4400.
Pick a project and a language, press "Load the example solution", then "Run code".
The page runs your code on your own machine and plays the result.

To check every project's example solution in every language from the terminal:

```
go run ./tool examples
```

## Solving a project in your own editor

Build the tool once, then create a folder for a project and a language.
Run `list` to see the projects and languages.

```
go build -o bin/exercism-project ./tool
bin/exercism-project list
bin/exercism-project new maze/solve-any ruby ~/my-maze
```

Write your solution in the folder's `main.rb`, then test it:

```
bin/exercism-project test ~/my-maze
bin/exercism-project test -open ~/my-maze
```

`test` prints each scenario's result.
With `-open` it also serves a page that plays the run.

## How a run works

1. The tool writes the language's interop layer and the world's library into the folder that holds the student's code.
2. If the language has a build command, the tool runs it once.
3. For each scenario, the tool creates two named pipes and starts the student's program with their paths in `INTEROP_CALLS` and `INTEROP_REPLIES`.
4. Each library function sends one tab-separated line: the function's name, the student's line number, then the arguments.
5. The world's rules, which are Go code inside the tool, handle the call.
   The tool replies with `ok` and a value, `error` and a reason, or `done`.
   On `error` the interop layer stops the student's program with exit code 1.
   On `done` it stops the program with exit code 0, because the scenario is complete.
6. The tool records each call with the events it caused, such as "moved to row 2, column 3".
7. When the program ends, the world's rules decide whether the scenario passed.
8. The page draws the recorded events.
   It holds no rules.

`test -json` prints the full result that the page plays.

## Errors on a line

The page shows an error as a tooltip next to the line it happened on, with the line marked in red.

- An error from a world's rules, such as walking into a wall, has a line in every language, because every call carries its line number.
- A syntax error or an exception has a line only if the language's runner reports it.
  A runner does that by writing events to the calls pipe.
  An event is one line with no reply: `@` and the type, the line number, then a JSON value, separated by tabs.
- A runner starts with `@launched` and the features it supports, for example `@launched	0	{"features":["line_errors"]}`.
  The result lists those features.
- With `line_errors`, the runner sends `@error` for a syntax error or an exception, and `@stopped` with the line it was on when the tool stops it for running too long.

Ruby has a runner, in `languages/ruby/runner/`.
It stands in for the Ruby test runner's `bin/run-program.sh`.
For the other four languages, a syntax error or an exception goes to the Output tab, and the tool marks the line if it can find one in the error text.

## What is where

| Path | What it holds |
|---|---|
| `worlds/<world>/spec.json` | The world's functions, with their arguments and return types |
| `worlds/<world>/rules/` | The world's rules and checks, in Go |
| `worlds/<world>/view/` | The JavaScript and CSS that draw a run |
| `worlds/<world>/projects/<project>/` | A project: `config.json`, `instructions.md`, `scenarios/` and an example solution per language in `.meta/examples/` |
| `languages/<language>/` | The interop layer, the templates for the library and the starter file, the build and run commands, and the runner if the language has one |
| `generated/` | Each world's library in each language, written by `go run ./tool generate` |
| `tool/` | The Go program that generates libraries, runs solutions and serves the page |
| `web/` | The page: the editor, the player and the layout |

## Adding things

To add a project to a world, add a folder under `worlds/<world>/projects/` and list it in the world's `world.json`.
A project is data only: instructions, scenarios, and the list of the world's functions it offers.

To add a function to a world, add it to `spec.json` and handle it in the world's `rules/`.
Then run `go run ./tool generate`, which rewrites `generated/` for every language.

To add a world, add its folder under `worlds/` and register its rules in `tool/catalog.go`.
A view exports `create(stage, initial)`, which draws the starting state and returns an object with `step(step)`.
`step` returns the animations for one call and how long the call takes.

To add a language, add its folder under `languages/` and list it in `tool/catalog.go`.

## What the MVP leaves out

- It runs on macOS and Linux only, because it uses Unix named pipes.
- It runs code directly on your machine, with no sandbox.
- Nothing connects it to the Exercism website, the test runners or the `exercism` CLI.
- Arguments and return values are numbers, strings and booleans, and a string can't contain a tab or a new line.
- In Bash, a function that returns a number or a string prints it, so calling it inside `$(...)` runs it in a subshell.
- The editor has basic highlighting only.
