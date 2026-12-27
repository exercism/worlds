# JavaScript

JavaScript runs in the page, so the engine doesn't run it.
The browser host in `playground/` has all four `programs` features: `stdout`, `stdout_per_line`, `structured_errors` and `executed_lines`.
The library here is a `.d.ts` file, which the playground shows beside the student's code.

A world's functions are on one object named after the world, such as `maze.move()`.
A student's own `move` function doesn't replace the world's, and the object can't be changed or declared again.
