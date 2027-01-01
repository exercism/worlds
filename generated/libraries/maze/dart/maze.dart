import 'interop.dart';

/// Moves the character one cell forward.
void move() {
  Interop.exec('move');
}

/// Turns the character 90 degrees to its left.
void turnLeft() {
  Interop.exec('turn_left');
}

/// Turns the character 90 degrees to its right.
void turnRight() {
  Interop.exec('turn_right');
}

/// Says whether the cell ahead of the character is free.
bool canMove() {
  return Interop.exec('can_move') == 'true';
}

/// Says whether the cell to the character's left is free.
bool canTurnLeft() {
  return Interop.exec('can_turn_left') == 'true';
}

/// Says whether the cell to the character's right is free.
bool canTurnRight() {
  return Interop.exec('can_turn_right') == 'true';
}
