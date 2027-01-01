//// Import this module to call the world's functions.
//// Each function has a twin that ends in `_at` and takes the line of the call.
//// The build writes the twin in place of each call in your code, so every call carries its line.

import interop

/// Moves the character one cell forward.
pub fn move() -> Nil {
  move_at(0)()
}

pub fn move_at(line: Int) -> fn() -> Nil {
  fn() {
    let _ = interop.exec("move", line, [])
    Nil
  }
}

/// Turns the character 90 degrees to its left.
pub fn turn_left() -> Nil {
  turn_left_at(0)()
}

pub fn turn_left_at(line: Int) -> fn() -> Nil {
  fn() {
    let _ = interop.exec("turn_left", line, [])
    Nil
  }
}

/// Turns the character 90 degrees to its right.
pub fn turn_right() -> Nil {
  turn_right_at(0)()
}

pub fn turn_right_at(line: Int) -> fn() -> Nil {
  fn() {
    let _ = interop.exec("turn_right", line, [])
    Nil
  }
}

/// Says whether the cell ahead of the character is free.
pub fn can_move() -> Bool {
  can_move_at(0)()
}

pub fn can_move_at(line: Int) -> fn() -> Bool {
  fn() {
    interop.to_bool(interop.exec("can_move", line, []))
  }
}

/// Says whether the cell to the character's left is free.
pub fn can_turn_left() -> Bool {
  can_turn_left_at(0)()
}

pub fn can_turn_left_at(line: Int) -> fn() -> Bool {
  fn() {
    interop.to_bool(interop.exec("can_turn_left", line, []))
  }
}

/// Says whether the cell to the character's right is free.
pub fn can_turn_right() -> Bool {
  can_turn_right_at(0)()
}

pub fn can_turn_right_at(line: Int) -> fn() -> Bool {
  fn() {
    interop.to_bool(interop.exec("can_turn_right", line, []))
  }
}
