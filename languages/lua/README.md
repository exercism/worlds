# Lua

Lua runs inside its test runner's image, `worlds/lua-test-runner`.
The runner's `bin/run-program.sh` has none of the `programs` features.
It runs `lua main.lua` and nothing more.
The image has Lua 5.5.
Nothing is built, and a scenario takes about 0.02 seconds.

A world's functions are global functions with the world's own names, such as `turn_left()`, and the student's file loads them with `require("maze")`.
A program that defines its own global `move` replaces the world's function without an error.
A `local function move()` hides it from that point in the file.

The interop layer finds the caller's line with `debug.getinfo`, by looking for the nearest frame in `main.lua`, so the student's code has to stay in that file for its lines to be reported.
Lua keeps no frame for a function that ends with a tail call.
So a call written as `return move()` inside a student's function is reported on the line that called that function.

The interop layer stops the program with `os.exit`, which `pcall` can't catch.
A `__gc` or `__close` handler doesn't run after the stop.
