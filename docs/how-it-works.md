# How Exercism Worlds works

The [README](../README.md) says how to set the playground up and run a project.
This file covers running from the terminal, how a run works, and how to add to the repo.

## Running from the terminal

You can also run a project without the page.
Run these commands in the `worlds` folder.

To run every project's example solution in every language:

```
go run ./cmd/engine examples
```

To run them in one language, name it:

```
go run ./cmd/engine examples LANG
```

Both commands run each language in its test runner's Docker image.
Add `-local` to run on your own machine, as the page's **Run locally** does:

```
go run ./cmd/engine examples -local LANG
```

Every engine command reads the languages, projects, world scripts and generated files from the copy built into the engine.
`npm run build` packs them into `engine/files.zip`, and Go builds that file into the engine, so one engine file has everything for its commit and runs from any folder.
To read them from a folder in their place, pass `-files <the folder>`, such as `-files .` for the checkout you are in.
The folder is laid out as the repo is after `npm run build`.

## The parts

| Part | What it does | Written in | Where |
|---|---|---|---|
| Engine | Hosts a world for one run on a server or a student's machine. It creates the pipes, starts and stops the student's code, runs the world's rules inside itself, and writes the record of the run. It is the only part written in Go. | Go, with the goja JavaScript engine inside | `engine/`, `cmd/engine/` |
| Interop | The few lines that pass a function call from the student's code to the engine and return the reply. | Each language | `languages/<language>/` |
| World: rules | A world's functions, state and rules. Plain logic with no access to the page. | TypeScript | `worlds/<world>/rules.ts` |
| World: scenarios | Starting states for a world, and the checks that decide a pass. | TypeScript | `worlds/<world>/scenarios/` |
| World: animator | Turns a world's events into what is drawn. It runs only in the browser. | TypeScript and CSS | `worlds/<world>/animator.ts`, listed in `worlds/animators.ts` |
| Core | Code shared by the engine, the browser host and the player. It defines what a world is, what an animator is, and the record of a run. It also holds the session that drives a world through one scenario and judges it. | TypeScript | `core/` |
| Browser host | Does the engine's job for JavaScript, inside the page. It runs the student's code in a web worker and reports each line. The website loads it with the worlds. | TypeScript | `browser/` |
| Project | Instructions, a stub, the functions it offers, and tasks that group scenarios. The same for every language. | Markdown and JSON | `projects/<project>/` |
| Playground | A page that stands in for the website: the player (timeline, scrubber, highlighted line, variables, output, error tooltips), and a server that runs each language through the engine. | TypeScript, run by Node | `playground/` |
| Build | Bundles each world for the engine and the browser. For each language, it writes each world's library and each project's starter file. | TypeScript, with esbuild inside | `build/` |

## How a run works in the engine

1. The engine copies the language's interop layer and the world's library from `generated/libraries/<world>/<language>/` into the folder that holds the student's code.
2. The engine builds the program once, for a language that needs a build.
   If the language's test runner has `bin/build-program.sh`, the engine calls it with the folder.
   Otherwise, if the language's `config.json` has a `build` command, the engine runs that.
3. The engine loads the world's script from `dist/worlds/` into goja.
4. For each scenario, the engine creates two named pipes and starts the student's program with their paths in `INTEROP_CALLS` and `INTEROP_REPLIES`.
   If the language's test runner can run a program, the engine starts it by calling the runner's `bin/run-program.sh` with the folder.
   Otherwise it uses the `run` command in the language's `config.json`.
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
The functions are on one object named after the world, such as `maze.move()` and `spaceInvaders.shoot()`.
The object and its name can't be changed.
So a student's own `move` function lives beside the world's, and a student's own `maze` variable is an error on its line.
The worker drives the world through the same session code as the engine, so the result has the same shape and the same verdicts.

The worker also does what a test runner does for another language, and has all three features.
JavaScript has no hook that reports each line, so the worker rewrites the student's code before it runs it.
`browser/javascript/instrument.ts` parses the code with Acorn, which is kept in `browser/vendor/acorn/`, and puts a call in front of each statement.
Each call names its line and gives the tracer a way to read every variable the line can see.
Every call goes on the line it reports, so an error or a print still has the student's line number.
`browser/javascript/tracer.ts` turns the calls into the record: it tells the session when a line starts, and which line set each variable.
If the code doesn't parse, the worker runs it as it was written, so the syntax error is the browser's own.

`npm test` runs the programs in `browser/javascript/testdata/traces.txt` through the rewriting, and compares what each one records with the trace written under it.
After a change that should alter a trace, run `UPDATE=1 npm test` and read the diff.

## Developing a world

A world's rules, scenarios and animator are TypeScript.
The playground bundles them on every request, so an edit shows up when you reload the page or press "Run code".
For a language that runs in the engine, the playground also builds the rules and the language's library afresh for each run, and gives them to the engine with `-files`.

The engine outside the playground uses the files built into it, which come from `engine/files.zip`.
After changing a world, a project, or a language's `config.json`, templates or files, run:

```
npm run build
```

It rewrites `dist/`, `generated/` and `engine/files.zip`.
CI fails if any of them is out of date.

The build writes these files:

| Files | What they are |
|---|---|
| `dist/worlds/<world>.js` | Each world's rules and scenarios, for the engine |
| `dist/browser/` | What a page loads: `index.js` with every world's rules and drawing code and the browser host, the worker, and each world's stylesheet and images |
| `generated/libraries/<world>/<language>/` | Everything a student's folder gets apart from their own file, such as `maze.rb` and `interop.rb` |
| `generated/starters/<project>/<language>/` | The file a student starts from |
| `generated/catalog.json` | Each world with its scenarios and their starting states, each project, and each language with its library's file in each world |
| `engine/files.zip` | Every file the engine reads: each language's `config.json`, `projects/`, `dist/worlds/`, `generated/libraries/` and `generated/starters/`, stored uncompressed so the same files always give the same archive |

Each language's templates use the syntax of Go's templates.
`build/template.ts` reads that syntax.
It fails with an error on any syntax it doesn't support, such as a template function it doesn't implement.
`npm test` checks `build/template.ts` against examples of that syntax.

A world's rules have three limits, so that they run the same in the engine and in a browser:

- They are plain logic: no page, no timers, no network and no files.
- Randomness comes only from the host's `random()`, which is seeded for each scenario.
- The rules and the animator stay in separate files, and the rules import nothing from the animator.

goja runs older JavaScript than a browser does.
The build compiles the rules down to ES2017, and `go test ./...` runs every scenario of every project through the engine, with a Bash program on the other end of the pipes.
That test runs the program with the machine's own Bash, so it needs no image.

## The record of a run

For each scenario, the result holds `lines_executed`: one entry for each run of a line, in order.
Each entry has the line's number and `events`, which is everything that happened during that run of the line, in the order it happened.
`core/result.ts` describes it.

```json
"lines_executed": [
  { "line": 3, "events": [ { "type": "variable_changed", "name": "steps", "value": "2" } ] },
  { "line": 4, "events": [
      { "type": "call", "name": "can_move", "result": true },
      { "type": "call", "name": "move", "events": [ { "type": "moved", "row": 1, "col": 0 } ] },
      { "type": "stdout", "text": "moved\n" } ] },
  { "line": 5, "events": [
      { "type": "call", "name": "move", "events": [ { "type": "bumped", "direction": "down" } ] },
      { "type": "error", "error": { "kind": "world", "message": "Ouch - you walked into a wall!", "start_line": 5 } } ] }
]
```

| Event | What it is |
|---|---|
| `call` | A call to one of the world's functions, with its arguments, its result, and the world's own events for the animator |
| `variable_changed` | The line set a variable, with the value as text |
| `stdout` | Something the code printed |
| `error` | A world's rules refused a call, the program raised an error, or it ran for too long. The error is in the test runners' error format. |
| `lines_stopped` | The runner stopped reporting lines because there were too many |

The session in `core/session.ts` builds the list by these rules:

- A line that starts gets a new entry.
- An event that names the line of the current entry joins that entry.
- An event that names another line starts a new entry for that line, because the line has carried on.
  So `x = walk(2)` on line 3 records as line 3, then the function's lines, then line 3 again with the change to `x`.
- An event with no line joins the current entry.
  If there is no entry yet, it starts one with `"line": null`.
- A runner with no `executed_lines` feature reports no lines, so each world call gets an entry of its own.
- At the end of the run, the program's plain output joins the record as one `stdout` event with no line, with the text of the `stdout` events left out.
  A runner sends each print to the pipe in place of the program's output, so the plain output holds only what the runner didn't catch, such as a subprocess's output or a build's warnings.
  If a runner also lets each print reach the output, the session finds every event's text there in order and cuts it out, so no print is recorded twice.
- A syntax or compile error stops the program before any of it runs, so it stays out of the list.
  It is in the scenario's `error`, beside the list.
  The scenario's `error` also holds any other error that stopped the run, so that a summary needs no list.

The record has no depth and no times, and it makes no choice about how a run is shown.

### From the record to frames

`playground/timeline.ts` turns `lines_executed` into frames, which are the steps a student moves between.
No other file in this repo does this.

- Every call to the world is a frame.
- A run of a line that makes no call, or one call, is one frame.
- A run of a line that makes several calls is a frame for the line, then one for each call.
- An error belongs to the last frame, and shows once that frame has played.

A frame takes as long as its call's animation.
A frame that draws nothing takes a tick, which is 40 milliseconds, and a project can set its own with `tick` in its `config.json`.
The highlighted line, the animation, the printed output, the variables and the error tooltip all read their times from the frames.

The Variables panel shows the last value of every variable that has changed so far, as one list for the whole program.
The record has no depth, so the panel can't keep a list for each function.

## What a test runner adds

The engine starts the student's program through the language's test runner, when the language has one that can run a program.
In production the engine sits inside the test runner's container.
It calls the runner's `bin/build-program.sh` once, if the runner has it, and then its `bin/run-program.sh` for each scenario.
The runner writes events to the calls pipe.

Everything on the pipe is one line of fields with tabs between them.
Inside a field, a tab is written `\t`, a new line `\n`, a carriage return `\r` and a backslash `\\`.
The same goes for a world call's arguments and its reply.
An event's first field is `@` and the event's name, and an event gets no reply.

| Event | Fields | Meaning |
|---|---|---|
| `@launched` | Each feature as a dotted name, such as `programs.stdout` | The runner has started, and these are its features. |
| `@line_started` | line | This line of the student's file is about to run. |
| `@variable_changed` | line, name, value | The named line set this variable to this value. |
| `@stdout_written` | line, text | The program printed this. The line is empty when the runner doesn't know it. |
| `@error_raised` | kind, line, type, message, then pairs of a name and a value (`file`, `start_column`, `end_line`, `end_column`, `raw`) | The program failed. The kind is `syntax`, `compile`, `runtime` or `timeout`. The line, type and message may be empty. |
| `@error_frame_added` | line, file, function | One place in the last error's stack, innermost first. |
| `@lines_stopped` | line | The runner has stopped reporting lines. |

No event carries a depth.
A runner sends the changes a line made before it announces the next line, and each change names the line that made it.
A change made by a function's last line is sent before the function returns.

The result passes the runner's features on, in their two groups, `tests` and `programs`.
Each feature in the `programs` group adds something to the record:

| Feature | Event | What the page shows |
|---|---|---|
| none | | World calls and their animations, and the output as one block at the end |
| `stdout_per_line` | `@stdout_written` | Each print at the moment it happened |
| `structured_errors` | `@error_raised`, `@error_frame_added` | An error as a tooltip on its line, at the moment it happened |
| `executed_lines` | `@line_started`, `@variable_changed` | Every line as it runs, with the variables it changed |

The engine also reads the earlier form of these events, which is `@` and a type (`line`, `variables`, `stdout` or `error`), then a JSON object.
In that form a line carries a depth, and a variable's change comes with the line after the one that made it.
The session turns both forms into the same record.

No deployed test runner can run a program yet.
Each test runner has the script on a branch, and the language's `languages/<slug>/README.md` says which features that script has.

The browser host does the same job for JavaScript, with all three features.
It has no pipe, so the worker calls the session directly.
For a language with none of the features, the output arrives as one block, and a syntax error or an exception goes to the Output panel with the line marked if the engine can find one in the error text.
An error from a world's rules, such as walking into a wall, has a line in every language, because every call carries its line number.

## Running a language on your own machine

The page's **Run locally** choice runs a language with no container.
So does `-local` on `engine test` and `engine examples`.

1. The engine looks for the language's test runner in a folder named `<slug>-test-runner`, beside the worlds repo.
   The worlds folder can have any name.
   If you keep the checkouts somewhere else, pass `-runners <the folder that holds them>` to the playground or the engine.
2. If that folder is missing, or has no `bin/run-program.sh`, the run stops with a message.
   The message names the folder and says how to get the scripts.
3. The engine writes the interop layer and the world's library into the solution's folder.
4. The engine calls the checkout's `bin/build-program.sh` and `bin/run-program.sh` with that folder, as the engine in a container calls the ones in `/opt/test-runner`.
   "What the engine asks of a test runner" below describes the calls.

The scripts run as you, with your `PATH` and your environment, so they use the toolchain you have installed.
What the program builds stays in the solution's folder.
For a run from the page or from `engine examples`, that is a folder the engine makes in your temp folder, one for each project and language.
So the engine writes nothing into the worlds repo or the test runner's checkout.
`engine test -local <folder>` builds in the folder you name.

Some test runners' scripts depend on files that exist only in their image.
Such a language has `"docker_only": true` in its `languages/<slug>/config.json`.
The page turns **Run locally** off for it, and `-local` stops with a message.
Once the scripts work from a checkout, remove the line.

The page starts on **Run locally** and keeps your choice in the browser, for every language.
For a language that only runs via Docker it shows **Run via Docker**, and leaves the saved choice as it was.

`engine/local.go` holds the lookup.
`go test ./...` checks it with a stand-in test runner made of Bash scripts, so it needs no checkout.

## Running a language in its test runner's image

In production the engine sits inside the language's test runner container.
On your machine it has to get there first, because a named pipe made on a Mac can't be shared with a container.
So for a language with `"test_runner": true` in its `config.json`, the engine on your machine does this for each run via Docker:

1. It builds itself for Linux with `go build`, once, and keeps the binary in your cache folder.
   Each checkout of the repo keeps its own binary, so two checkouts at different commits can run at the same time.
   This step needs the engine to start from inside the repo.
   `go run ./cmd/engine`, `npm start` and `go test ./...` all start it from there.
2. It creates a container from the image named `worlds/<slug>-test-runner`, with the network and memory limit that production gives that test runner.
   Production's tooling invoker reads them from its `tools.json`, and `engine/tools.json` is a copy of that file, so copy it again from https://github.com/exercism/tooling-invoker whenever it changes there.
   A test runner with no entry there gets no network and 3 GB, as it does in production.
   A runner with `"network": "internal"`, such as Gleam's, joins Docker's `internal` network, which the engine creates with `docker network create --internal internal` if it doesn't exist yet.
   That network reaches no other machine.
   If `WORLDS_IMAGE_PREFIX` is set, its value replaces `worlds` in that name.
   With `WORLDS_IMAGE_PREFIX=worlds-lines`, the engine runs `worlds-lines/python-test-runner`, so a build from one branch can sit beside another branch's build.
   It copies three things into the container: the Linux engine, the student's folder at `/solution`, and a copy of the files the engine reads.
   That copy holds `languages/`, `projects/`, each world's script and the language's library for the world.
   The container shares no folder with your machine, because Docker Desktop on a Mac sometimes hung on a shared folder when several containers used one at the same time.
   So whatever the program writes to `/solution` stays in the container.
3. It starts the container.
   The engine in the container runs `engine run`, which starts the student's program through `/opt/test-runner/bin/run-program.sh` and prints the result as JSON.
4. The engine on your machine reads that result and removes the container.

The page's **Run via Docker** choice, `engine test`, `engine examples` and the tests all go through this, so nothing else changes for them.
`engine/image.go` holds all of it, and none of it runs in production.

### Building an image

Build the image from a checkout of the test runner, on the branch that has `bin/run-program.sh`, and give it the name the engine looks for:

```
docker build -t worlds/<slug>-test-runner <path to the test runner's checkout>
```

For example, `docker build -t worlds/ruby-test-runner ~/Code/exercism/ruby-test-runner`.
Build it again after each change to the runner, because the image holds a copy of the runner's files.
If Docker has no image with that name, the run will stop with a message that names the image.

### What the engine asks of a test runner

A test runner provides one or two scripts in `/opt/test-runner/bin`.
Both must be executable.

| Script | Who needs it | When the engine runs it |
|---|---|---|
| `build-program.sh` | A language with a build step, such as Go, Rust or Java | Once, before the first scenario |
| `run-program.sh` | Every language | Once for each scenario |

The engine runs both scripts the same way:

- The one argument is the student's folder, `/solution`, which is also the working directory.
- `/solution` holds the student's file, the interop layer, the world's library and the language's other files, all written by the engine before it runs either script.
- `INTEROP_CALLS` and `INTEROP_REPLIES` hold the paths of two named pipes.
  The engine makes a new pair for each run of a script.
- The script has 10 seconds.
  After that the engine sends `SIGTERM` to the script's process group, and `SIGKILL` half a second later.
- The engine keeps what the script prints to stdout and stderr.
- The script leaves no process behind when it ends, such as a compiler daemon or a build server.

`bin/build-program.sh /solution` builds the program and does nothing else:

- It leaves what it built where `run-program.sh` will find it.
  `/solution` is the place for that, because both scripts can write there.
  A container's `/tmp` is often a `tmpfs` that doesn't allow a file in it to be run.
- It exits with 0 if the program built, and with the compiler's exit code if it didn't.
- If the build fails, the engine starts no program.
  It gives every scenario the build's output and exit code, so the student sees the compile error in each scenario, as they did when each scenario built the program.
- A runner with the `structured_errors` feature sends `@launched` and the compile error as an `@error_raised` event on `INTEROP_CALLS`, as it would from `run-program.sh`.
  A runner with no features sends nothing, and the engine looks for the line in the compiler's output.
- If the build works, the engine puts what it printed at the start of each scenario's output, so a compiler's warnings still reach the student.
  A build that works should print nothing to stdout.

`bin/run-program.sh /solution` runs the program once and exits with the program's exit code:

- With a `build-program.sh` next to it, it only runs what that script built.
  It doesn't build, and it doesn't check whether the build is up to date.
- A language with no build step, such as Ruby or Python, has only this script, and nothing changes for it.
- A runner that has only this script and builds inside it still works, and pays for the build in every scenario's 10 seconds.

Go's and Rust's runners are the models for the two scripts.
`languages/go/README.md` and `languages/rust/README.md` link to them.

### Adding a language that runs this way

A language is its own folder, its example solutions and its generated libraries.
Adding one changes no other file.

1. Add `languages/<slug>/config.json` with `"test_runner": true` and no `build` or `run`.
   `languages/ruby/config.json` and `languages/go/config.json` are the models.
   Its `editor` entry gives the playground's editor the language's keywords, the characters that start a comment, and what the Tab key types if that isn't two spaces.
   If the language prints an error's line in a form the engine doesn't know, add `error_line`, as "Marking the line of an error" below describes.
   If the scripts depend on files that exist only in the image, add `"docker_only": true`.
2. Add the interop layer in `languages/<slug>/files/`, and the library and starter templates.
3. Add `languages/<slug>/README.md`.
   It says where the test runner's scripts are, whether the runner has a build script, which features it has, and anything a student or a maintainer would trip over in this language.
4. Add an example solution for each project in `projects/<project>/.meta/examples/<slug>/`.
5. Run `npm run build`, which writes the language's libraries to `generated/libraries/<world>/<slug>/` and its starter files to `generated/starters/<project>/<slug>/`.
   It changes nothing in `dist/` or in another language's folder.
6. Build the image, as above.
7. Run `go run ./cmd/engine examples <slug>`, which runs every project's example in the language through its image.
8. Run `WORLDS_LANGUAGES=<slug> go test ./...`.
   It runs the engine's own tests, then the same examples through the image.
   With `WORLDS_LANGUAGES` left out, the test runs every language that has an image on the machine.
   On a machine with no image for a language, such as CI, the test skips that language.

To see what the script does on its own, start a shell in the image with `docker run --rm -it --entrypoint sh worlds/<slug>-test-runner`.

### Marking the line of an error

A runner with no `structured_errors` feature sends no error events, so the engine looks for the line in what the compiler or the program printed.
The engine knows the forms that many languages share: `main.rb:5`, `Program.cs(5,2)`, `main.sh: line 5` and `Program.cs:line 5`, each starting with the name of the language's `main` file.
If a language prints another form, its `config.json` gives it as a regular expression in `error_line`, with a group around the line number.
For example, OCaml prints `File "main.ml", line 5` for a compile error and `file "main.ml", line 5` in a backtrace, so `languages/ocaml/config.json` has:

```
"error_line": "\"main\\.ml\", line (\\d+)"
```

The engine tries the language's `error_line` first, and then the shared forms.
It takes the first match in the output.
`go test ./...` fails if an `error_line` isn't a valid Go regular expression with a group.
To check a new language, break an example on a known line, run it with `go run ./cmd/engine test -json <folder>`, and read `line` in the result.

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
npm start -- -folder ~/my-maze
```

## Using the worlds from the website

The website takes the worlds and the projects from this repo, and nothing else.
The player, which plays the record of a run, belongs to the website.

The website imports this repo as the package `@exercism/worlds`.
`package.json` makes `browser/index.ts` the package's entry.
It exports:

- `worlds` holds each world's rules and scenarios, keyed by the world's slug.
- `animators` holds each world's drawing code, keyed by the world's slug.
- `runInBrowser` is the browser host.
  It runs a student's JavaScript against a project's scenarios and returns the record.
- The types of the record of a run come from `core/result.ts`, such as `RunResult` and `LineExecuted`.
- The types of a world and of its drawing code come from `core/world.ts` and `core/animator.ts`, such as `CreateAnimator`.

To load the worlds at a commit without the package, a page loads the files in `dist/browser/` at that commit.
`dist/browser/index.js` is `browser/index.ts` bundled as a module, `dist/browser/worker.js` is the browser host's worker, and `dist/browser/worlds/<world>/` holds each world's `animator.css` and its images.
The website reads the rest at that commit: `generated/catalog.json`, each project's `instructions.md`, and the files in `generated/libraries/` and `generated/starters/`.

In development, the website's page at `/temp/worlds` gets each project and each run from the playground's API.
The API answers the playground's own page and `http://local.exercism.io:3020`, which is the website in development.
To let another page call it, start the playground with `-origin <the page's origin>`.
The API refuses a request from any other site's page, because a run executes code on your machine.

## Adding things

To add a project, add a folder under `projects/` with a `config.json`, an `instructions.md`, and an example solution for each language in `.meta/examples/`.
A project is data only.

To add a scenario, add it to the world's `scenarios/`, then name it in a project's task.

To add a function to a world, add it to `functions` in the world's `rules.ts` and handle it in `call`.
Then run `npm run build`, which rewrites the library for every language.

To add a world, add its folder under `worlds/`, then list it in `worlds/index.ts` and its animator in `worlds/animators.ts`.

To add a language, add its folder under `languages/`.
"Adding a language that runs this way" above has the steps for a language that runs in its test runner's image.

## What the MVP leaves out

- The engine runs on macOS and Linux only, because it uses Unix named pipes.
- A test runner that has no `bin/build-program.sh` yet builds the program again for each scenario.
- Nothing connects it to the `exercism` CLI.
- Arguments and return values are numbers, strings and booleans.
  No world has a function that takes or returns a string yet, so no language's interop layer has had to escape one.
- In the browser, the worker stops a run after 10 seconds, between two lines, and keeps what happened up to then.
  If the code is stuck inside one line, the page stops the worker 3 seconds later, and the record of that run is lost.
- The Variables panel is one list for the whole program.
  A variable stays in it after its function or block ends, and two variables with one name share a row.
- The editor has basic highlighting only.
- A traced run stops reporting lines after 10,000.
- Each language's own limits are in its `languages/<slug>/README.md`.
