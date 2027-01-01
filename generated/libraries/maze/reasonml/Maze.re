/* Moves the character one cell forward. */
let move = (): unit =>
  ignore(Interop.exec("move", [||]));

/* Turns the character 90 degrees to its left. */
let turnLeft = (): unit =>
  ignore(Interop.exec("turn_left", [||]));

/* Turns the character 90 degrees to its right. */
let turnRight = (): unit =>
  ignore(Interop.exec("turn_right", [||]));

/* Says whether the cell ahead of the character is free. */
let canMove = (): bool =>
  Interop.exec("can_move", [||]) == "true";

/* Says whether the cell to the character's left is free. */
let canTurnLeft = (): bool =>
  Interop.exec("can_turn_left", [||]) == "true";

/* Says whether the cell to the character's right is free. */
let canTurnRight = (): bool =>
  Interop.exec("can_turn_right", [||]) == "true";
