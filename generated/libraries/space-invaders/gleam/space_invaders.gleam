//// Import this module to call the world's functions.
//// Each function has a twin that ends in `_at` and takes the line of the call.
//// The build writes the twin in place of each call in your code, so every call carries its line.

import interop

/// Moves the laser cannon one position to the left.
pub fn move_left() -> Nil {
  move_left_at(0)()
}

pub fn move_left_at(line: Int) -> fn() -> Nil {
  fn() {
    let _ = interop.exec("move_left", line, [])
    Nil
  }
}

/// Moves the laser cannon one position to the right.
pub fn move_right() -> Nil {
  move_right_at(0)()
}

pub fn move_right_at(line: Int) -> fn() -> Nil {
  fn() {
    let _ = interop.exec("move_right", line, [])
    Nil
  }
}

/// Fires the laser upwards.
pub fn shoot() -> Nil {
  shoot_at(0)()
}

pub fn shoot_at(line: Int) -> fn() -> Nil {
  fn() {
    let _ = interop.exec("shoot", line, [])
    Nil
  }
}

/// Says whether an alien is above the laser cannon.
pub fn is_alien_above() -> Bool {
  is_alien_above_at(0)()
}

pub fn is_alien_above_at(line: Int) -> fn() -> Bool {
  fn() {
    interop.to_bool(interop.exec("is_alien_above", line, []))
  }
}
