# Include this file to call the world's functions.
# Each function has a twin that ends in "_at" and takes the line of the call.
# The build writes the twin in place of each call in your code, so every call carries its line.

@include "interop"

# Moves the laser cannon one position to the left.
function move_left() {
  move_left_at(0)
}

function move_left_at(__line) {
  interop::exec("move_left", __line, "")
}

# Moves the laser cannon one position to the right.
function move_right() {
  move_right_at(0)
}

function move_right_at(__line) {
  interop::exec("move_right", __line, "")
}

# Fires the laser upwards.
function shoot() {
  shoot_at(0)
}

function shoot_at(__line) {
  interop::exec("shoot", __line, "")
}

# Says whether an alien is above the laser cannon.
function is_alien_above() {
  return is_alien_above_at(0)
}

function is_alien_above_at(__line) {
  return interop::exec("is_alien_above", __line, "") == "true"
}
