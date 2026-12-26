# Exercism Worlds

A world is something a student's code can act in, such as a maze or a game of Space Invaders.
The student's code calls a few functions, such as `move` and `turn_left`, and the run plays back as an animation.
A project is an exercise set in a world.
It is written once and solved in any language.

This repo is an MVP.
It has two worlds, two projects in each, and six languages: Ruby, Go, Bash, C#, F# and JavaScript.

## Running it

You need Go, and the toolchain of each language you want to run (Ruby, Go, Bash, and the .NET SDK for C# and F#).
JavaScript needs nothing, because it runs in the page.

```
go run ./cmd/playground
```

Then open http://localhost:4400.
Pick a project and a language, press "Load the example solution", then "Run code".

To run every project's example solution in every language from the terminal:

```
go run ./cmd/engine examples
```

## The parts

| Part | What it does | Written in | Where |
|---|---|---|---|
| Engine | Hosts a world for one run on a server or a student's machine. It creates the pipes, starts and stops the student's code, runs the world's rules inside itself, and writes the record of the run. | Go, with the goja JavaScript engine inside | `engine/`, `cmd/engine/` |
| Interop | The few lines that pass a function call from the student's code to the engine and return the reply. | Each language | `languages/<language>/` |
| World: rules | A world's functions, state and rules. Plain logic with no access to the page. | TypeScript | `worlds/<world>/rules.ts` |
| World: scenarios | Starting states for a world, and the checks that decide a pass. | TypeScript | `worlds/<world>/scenarios/` |
| World: animator | Turns a world's events into what is drawn. It runs only in the browser. | TypeScript and CSS | `worlds/<world>/animator.ts` |
| Core | What the engine and the browser host share: what a world is, the record of a run, and the session that drives a world through one scenario and judges it. | TypeScript | `core/` |
| Project | Instructions, a stub, the functions it offers, and tasks that group scenarios. The same for every language. | Markdown and JSON | `projects/<project>/` |
| Playground | A page that stands in for the website: the player (timeline, scrubber, highlighted line, error tooltips) and the browser host, which runs JavaScript in the page. | TypeScript, served by Go | `playground/`, `cmd/playground/` |
| Build | Bundles each world for the engine, and writes each world's library in each language. | Go, with esbuild inside | `cmd/build/`, `bundler/` |

## How a run works in the engine

1. The engine writes the language's interop layer and the world's library into the folder that holds the student's code.
2. If the language has a build command, the engine runs it once.
3. The engine loads the world's script from `dist/worlds/` into goja.
4. For each scenario, the engine creates two named pipes and starts the student's program with their paths in `INTEROP_CALLS` and `INTEROP_REPLIES`.
5. Each library function sends one tab-separated line: the function's name, the student's line number, then the arguments.
6. The engine passes the call to the world's rules and sends back their reply: `ok` and a value, `error` and a reason, or `done`.
   On `error` the interop layer stops the student's program with exit code 1.
   On `done` it stops the program with exit code 0, because the scenario is complete.
7. When the program ends, the scenario's checks decide whether it passed.
8. The engine puts the scenarios together into one result, with a status for each task.
   A run passes once every task that isn't a bonus has passed.

`go run ./cmd/engine test -json <folder>` prints that result.
`core/result.ts` describes it.

## How a run works in the browser

JavaScript runs with no server.
The browser host starts a web worker for each scenario.
The worker holds the student's code and the world's rules, so each function is an ordinary call.
The worker drives the world through the same session code as the engine, so the result has the same shape and the same verdicts.

## Developing a world

A world's rules, scenarios and animator are TypeScript.
The playground bundles them on every request, so an edit shows up when you reload the page or press "Run code".
For a language that runs in the engine, the playground also bundles the rules afresh for each run.

The engine outside the playground uses the scripts in `dist/worlds/`.
After changing a world, run:

```
go run ./cmd/build
```

It rewrites `dist/` and `generated/`.
CI fails if either is out of date.

A world's rules have three limits, so that they run the same in the engine and in a browser:

- They are plain logic: no page, no timers, no network and no files.
- Randomness comes only from the host's `random()`, which is seeded for each scenario.
- The rules and the animator stay in separate files, and the rules import nothing from the animator.

goja runs older JavaScript than a browser does.
The build compiles the rules down to ES2017, and `go test ./...` runs every scenario of every project through the engine, with a Bash program on the other end of the pipes.

## Errors on a line

The page shows an error as a tooltip next to the line it happened on, with the line marked in red.

- An error from a world's rules, such as walking into a wall, has a line in every language, because every call carries its line number.
- A syntax error or an exception has a line only if whatever ran the code reports it.
  A test runner does that by writing events to the calls pipe.
  An event is one line with no reply: `@` and the type, the line number, then a JSON value, separated by tabs.
- A test runner starts with `@launched` and the features it supports, for example `@launched	0	{"features":["line_errors"]}`.
  The result lists those features.
- With `line_errors`, the runner sends `@error` for a syntax error or an exception, and `@stopped` with the line it was on when the engine stops it for running too long.

Ruby has a stand-in for its test runner's `bin/run-program.sh`, in `languages/ruby/runner/`.
The browser host reports JavaScript's errors with their lines too.
For Go, Bash, C# and F#, a syntax error or an exception goes to the Output tab, and the engine marks the line if it can find one in the error text.

## Solving a project in your own editor

```
go build -o bin/engine ./cmd/engine
bin/engine list
bin/engine new solve-any-maze ruby ~/my-maze
bin/engine test ~/my-maze
```

`test` prints each task and scenario.
To watch the run, start the playground on the folder.
It runs the code in the folder each time you press "Run code".

```
go run ./cmd/playground -folder ~/my-maze
```

## Adding things

To add a project, add a folder under `projects/` with a `config.json`, an `instructions.md`, and an example solution for each language in `.meta/examples/`.
A project is data only.

To add a scenario, add it to the world's `scenarios/`, then name it in a project's task.

To add a function to a world, add it to `functions` in the world's `rules.ts` and handle it in `call`.
Then run `go run ./cmd/build`, which rewrites the library for every language.

To add a world, add its folder under `worlds/`, then list it in `worlds/index.ts` and its animator in `playground/animators.ts`.

To add a language, add its folder under `languages/` and list it in `engine/catalog.go`.

## What the MVP leaves out

- The engine runs on macOS and Linux only, because it uses Unix named pipes.
- It runs code directly on your machine, with no sandbox.
- Nothing connects it to the Exercism website, the test runners or the `exercism` CLI.
- Arguments and return values are numbers, strings and booleans, and a string can't contain a tab or a new line.
- In Bash, a function that returns a number or a string prints it, so calling it inside `$(...)` runs it in a subshell.
- In the browser, a loop that never calls a function is stopped after 10 seconds, and the calls before it are lost.
- The editor has basic highlighting only.
- `go run ./tool serve` still works as the old name for the playground.
