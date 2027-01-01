// These functions are ready to use in your code, as maze.move() and so on.
declare namespace maze {
  // Moves the character one cell forward.
  function move(): void;

  // Turns the character 90 degrees to its left.
  function turnLeft(): void;

  // Turns the character 90 degrees to its right.
  function turnRight(): void;

  // Says whether the cell ahead of the character is free.
  function canMove(): boolean;

  // Says whether the cell to the character's left is free.
  function canTurnLeft(): boolean;

  // Says whether the cell to the character's right is free.
  function canTurnRight(): boolean;
}
