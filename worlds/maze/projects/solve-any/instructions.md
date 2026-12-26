# Solve any maze

Write one program that takes the character from the blue cell to the green cell in every maze.
The same program runs against six mazes, so it can't rely on knowing the route.

You have three functions that act:

- `move` moves the character one cell forward.
- `turn_left` turns the character 90 degrees to its left.
- `turn_right` turns the character 90 degrees to its right.

You have three functions that look:

- `can_move` says whether the cell ahead is free.
- `can_turn_left` says whether the cell to the character's left is free.
- `can_turn_right` says whether the cell to the character's right is free.

Walls, fire and the edge of the maze all count as blocked.
The run stops with an error if the character walks into any of them.
The run ends as soon as the character reaches the green cell, so your program can loop forever.

The library tab shows how each function is spelled in your language.
