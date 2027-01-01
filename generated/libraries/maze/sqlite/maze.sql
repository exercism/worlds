-- The functions your program can call.
-- Call one wherever SQL takes an expression, as in SELECT move();
-- A function that does something gives NULL.
-- A function that says yes or no gives 1 or 0.
--
-- SQL has no statement that defines a function, so this file only describes them.
-- Before your program runs, the build reads the "function" lines below and writes each
-- call in your code as a call out of SQLite, with the line it is on.

-- function move()
--   Moves the character one cell forward.

-- function turn_left()
--   Turns the character 90 degrees to its left.

-- function turn_right()
--   Turns the character 90 degrees to its right.

-- function can_move() returns boolean
--   Says whether the cell ahead of the character is free.

-- function can_turn_left() returns boolean
--   Says whether the cell to the character's left is free.

-- function can_turn_right() returns boolean
--   Says whether the cell to the character's right is free.
