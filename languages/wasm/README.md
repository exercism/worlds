# WebAssembly

WebAssembly runs inside its test runner's image, `worlds/wasm-test-runner`.
The runner's scripts are on the `run-program` branch of https://github.com/iHiD/wasm-test-runner.
`bin/build-program.sh` compiles `main.wat` to `main.wasm` once, in about 0.06 seconds, with the `compileWat` function that the track's test files use.
`bin/run-program.sh` instantiates `main.wasm` with Node for each scenario and calls its `main`, in about 0.05 seconds, of which 0.03 is Node starting.

The image builds for ARM and for x86-64, so it runs on an ARM Mac with no emulation of the container.

## What the student writes

On the WebAssembly track a student writes a module in the text format, and a JavaScript test file instantiates it and calls its exports.
A project works the same way.
The student writes `main.wat` and exports a function named `main`, which takes nothing and returns nothing.
The test runner's `bin/run-program.mjs` is the JavaScript side.

A module can do nothing outside itself except call the functions it imports, so a world's functions are imports:

```wat
(module
  (import "maze" "move" (func $move))
  (import "maze" "can_move" (func $can_move (result i32)))

  (func (export "main")
    (if (call $can_move)
      (then
        (call $move)
      )
    )
  )
)
```

The first name is the world, with `_` where its slug has `-`, as in `"space_invaders"`.
The second is the function's name as the world spells it.
The name after `$` is the student's own choice.
The starter file imports every function of the world, and a program can delete the imports it doesn't use.

Every number is an `i32`, and a boolean is an `i32` that is 1 for true and 0 for false.
A string a program passes is two numbers: where its bytes start in the memory the module exports as `mem`, and how many bytes there are.
A function that returns a string takes two more numbers, where to write it and how many bytes fit, and returns how many bytes it wrote.
No world has a function with a string yet, so no example uses one.
The template was checked once with a function added to the maze for the check.

A world's library is a JavaScript file, such as `maze.mjs`.
A comment above each function gives its import line.
The test runner loads the file because the module imports from `"maze"`, and passes it the track's `WasmRunner`, which reads the program's memory.

A program can also import the `console` and `math` functions that an exercise on the track can, such as `(import "console" "log_i32_s" (func $log (param i32)))`.
Those are the only way to print.

## How a call finds its line

A module's binary form holds no line numbers, and the track's compiler (wabt) can't add them.
When a world's function is called, the JavaScript stack names the place of the calling instruction in `main.wasm`, as in `wasm://wasm/187cc1aa:wasm-function[3]:0x5d`.
`lines.mjs` turns that place into a line of `main.wat`.

It lists the call instructions of each function twice: from the text, with their lines, and from the binary, with their places.
The functions are in the same order in both files.
So are the calls inside a function, once a folded instruction such as `(i32.add (call $a) (call $b))` is read with its operands first.
The two lists are matched up, and the result is a table from a place in the binary to a line.
The table is made on the first call of each run.

A test runner can give the lines itself, and the runner's feature branches below do.
If the runner sets `globalThis.worldsRunner`, `interop.mjs` asks it for each call's line, and `lines.mjs` isn't used.

The module is compiled exactly as the student wrote it, with nothing rewritten.
So `call`, the folded `(call ...)` and `call_indirect` all report the line the instruction is on.
A call written over several lines reports the line that has the word `call`.

A call's line is 0 in two cases:

- A function's two lists have different lengths, which would mean `lines.mjs` misread the text. Every call in that function then reports 0, and the other functions keep their lines.
- The call didn't come from the module, for example a table that holds a world's function and is called from JavaScript.

`lines.mjs` reads the instructions that the track's compiler has turned on.
Tail calls, garbage-collected types and threads are turned off there, so a program can't use them.

## Stopping the program

`interop.mjs` stops the program with Node's `process.exit`, which no WebAssembly code can catch.

A compile error has the form `main.wat:5:11: error:`, so the engine marks its line.

A trap, such as `unreachable`, a read outside the memory or a division by zero, stops the program with a message.
If the runner has its own line table, `interop.mjs` adds the line of the instruction, as "at main.wat:5".
With no table, it adds the line of the function it happened in, as "in the function that starts at main.wat:7".
The engine marks that line.
A program that calls itself forever ends the same way, with "Maximum call stack size exceeded".

Three mistakes stop a run with a message and no line:

- An import of a function the world doesn't have, such as `(import "maze" "moev" ...)`, is a `LinkError` that names the import.
- An import from a module that isn't the world, `console` or `math` names the file that is missing.
- A module with no export named `main` says so.

A module's start function runs before `main`, and it can call the world too.

## Features

The runner's `features-list` branch, https://github.com/iHiD/wasm-test-runner/pull/2, sends `@launched` before the program starts, with `tests.results_per_test`, `tests.task_ids` and `programs.stdout`.

Each of the three feature branches below starts with the same commit.
Once the track's compiler has checked `main.wat`, `wasm-tools parse --generate-dwarf lines` builds the `main.wasm` that runs, and the build writes `main.lines.json` from its DWARF line table.
The table gives the line of `main.wat` for any WebAssembly frame in a JavaScript stack, so prints, world calls and traps get their exact line.
`bin/run-program.mjs` sets `globalThis.worldsRunner`, which `interop.mjs` asks for each call's line, and which writes the runner's buffered events before each call.

The runner's `executed-lines` branch, https://github.com/iHiD/wasm-test-runner/pull/3, announces `programs.executed_lines`.

- The build rewrites the module as `wasm-tools print --print-offsets --name-unnamed` prints it, with one instruction on each line and every reference named.
  It adds a call to a function imported from `"__worlds"` in front of each instruction on a new line of `main.wat`, and after each `local.set`, `local.tee` and `global.set` of a number.
  The copy runs as `main.wasm`, with its own line table.
- The tracer sends `@line_started` for each line, and leaves out a repeat of the line that is running, except for the first line of a function and of each turn of a loop.
  It sends `@variable_changed` for each set, with locals and globals by their names, such as `$count`, and a local with no name as `local 1`.
  A function's parameters are sent with its first line.
- In folded instructions the operands run first, so `(local.set $total (call $walk (i32.const 2)))` sends `$walk`'s lines before the change.
- Stores to memory, and values of type `v128` or a reference type, send nothing.
- After 10,000 lines the tracer sends `@lines_stopped` and the program carries on untraced.

The runner's `structured-errors` branch, https://github.com/iHiD/wasm-test-runner/pull/4, announces `programs.structured_errors`.

- The build sends each of wabt's errors as `@error_raised`, with its line, column and the error's three lines of text as `raw`.
  The first error from wabt's parser has the kind `syntax`, and only that one is sent.
  A name that doesn't exist or is defined twice, and each validation error, has the kind `compile`.
- A runtime error is sent with the kind `runtime`, the line of the innermost WebAssembly frame and the error's class, such as `RuntimeError`.
  Then one `@error_frame_added` follows for each WebAssembly frame, innermost first, named by the function's name or the name it is exported as.

The runner's `stdout-per-line` branch, https://github.com/iHiD/wasm-test-runner/pull/5, announces `programs.stdout_per_line`.

- Every `console` print reaches `console.log` in the track's `WasmRunner`.
  The runner replaces `console.log`, and sends each print as `@stdout_written` with the line that called it, from the stack and the line table.
  The print no longer reaches stdout.
