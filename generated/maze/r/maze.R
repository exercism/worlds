source("interop.R")

# Moves the character one cell forward.
move <- function() {
  invisible(exec_interop("move"))
}

# Turns the character 90 degrees to its left.
turn_left <- function() {
  invisible(exec_interop("turn_left"))
}

# Turns the character 90 degrees to its right.
turn_right <- function() {
  invisible(exec_interop("turn_right"))
}

# Says whether the cell ahead of the character is free.
can_move <- function() {
  exec_interop("can_move") == "true"
}

# Says whether the cell to the character's left is free.
can_turn_left <- function() {
  exec_interop("can_turn_left") == "true"
}

# Says whether the cell to the character's right is free.
can_turn_right <- function() {
  exec_interop("can_turn_right") == "true"
}
