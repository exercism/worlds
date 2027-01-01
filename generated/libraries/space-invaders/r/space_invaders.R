source("interop.R")

# Moves the laser cannon one position to the left.
move_left <- function() {
  invisible(exec_interop("move_left"))
}

# Moves the laser cannon one position to the right.
move_right <- function() {
  invisible(exec_interop("move_right"))
}

# Fires the laser upwards.
shoot <- function() {
  invisible(exec_interop("shoot"))
}

# Says whether an alien is above the laser cannon.
is_alien_above <- function() {
  exec_interop("is_alien_above") == "true"
}
