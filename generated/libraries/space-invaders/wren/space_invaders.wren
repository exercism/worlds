import "./interop" for Interop

class SpaceInvaders {
  // Moves the laser cannon one position to the left.
  static moveLeft() {
    Interop.exec("move_left", [])
  }

  // Moves the laser cannon one position to the right.
  static moveRight() {
    Interop.exec("move_right", [])
  }

  // Fires the laser upwards.
  static shoot() {
    Interop.exec("shoot", [])
  }

  // Says whether an alien is above the laser cannon.
  static isAlienAbove() {
    return Interop.exec("is_alien_above", []) == "true"
  }
}
