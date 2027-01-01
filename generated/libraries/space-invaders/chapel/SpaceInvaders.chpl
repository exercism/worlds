module SpaceInvaders {
  import Interop;

  // The pragma gives each function a hidden argument with the line of the code that calls it.
  // The compiler obeys the pragma in a user's module only on an inline function.

  // Moves the laser cannon one position to the left.
  pragma "insert line file info"
  inline proc moveLeft() {
    Interop.exec("move_left", __primitive("_get_user_line"));
  }

  // Moves the laser cannon one position to the right.
  pragma "insert line file info"
  inline proc moveRight() {
    Interop.exec("move_right", __primitive("_get_user_line"));
  }

  // Fires the laser upwards.
  pragma "insert line file info"
  inline proc shoot() {
    Interop.exec("shoot", __primitive("_get_user_line"));
  }

  // Says whether an alien is above the laser cannon.
  pragma "insert line file info"
  inline proc isAlienAbove(): bool {
    return Interop.exec("is_alien_above", __primitive("_get_user_line")) == "true";
  }
}
