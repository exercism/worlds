# C++

C++ runs inside its test runner's image, `worlds/cpp-test-runner`.
The runner's `bin/run-program.sh` has none of the `programs` features.
It copies the folder to `/tmp`, builds every `.cpp` file there with `g++ -std=c++17 -Wall -Wextra -Wpedantic`, and runs the program, in about 0.4 seconds for each scenario.
The compiler's warnings come back at the start of the program's error output.

Each of a world's functions is an ordinary function in the world's header.
Its last parameter is an `interop::Caller`, and its default value is the line of the code that makes the call, read with `__builtin_LINE()`.
An `int` doesn't convert to an `interop::Caller`, so `move(3)` doesn't compile.
A call through a pointer to `move` has no default value to use, so it has to pass `interop::Caller::here()` itself.
A program that defines its own `move()` will not compile, because a call to `move()` could mean either function.

`interop::exec` stops the program with `std::_Exit`, after flushing its output.
Nothing in the student's code can stop that: no `catch` block, destructor or `atexit` handler runs.
