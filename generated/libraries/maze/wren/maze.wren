import "./interop" for Interop

class Maze {
  // Moves the character one cell forward.
  static move() {
    Interop.exec("move", [])
  }

  // Turns the character 90 degrees to its left.
  static turnLeft() {
    Interop.exec("turn_left", [])
  }

  // Turns the character 90 degrees to its right.
  static turnRight() {
    Interop.exec("turn_right", [])
  }

  // Says whether the cell ahead of the character is free.
  static canMove() {
    return Interop.exec("can_move", []) == "true"
  }

  // Says whether the cell to the character's left is free.
  static canTurnLeft() {
    return Interop.exec("can_turn_left", []) == "true"
  }

  // Says whether the cell to the character's right is free.
  static canTurnRight() {
    return Interop.exec("can_turn_right", []) == "true"
  }
}
