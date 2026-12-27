provide *
import js-file("interop") as Interop

# Each function is made by the interop layer, so that a call carries the line of the code that makes it.

# Moves the laser cannon one position to the left.
move-left = Interop.world-function("move_left", 0, "")

# Moves the laser cannon one position to the right.
move-right = Interop.world-function("move_right", 0, "")

# Fires the laser upwards.
shoot = Interop.world-function("shoot", 0, "")

# Says whether an alien is above the laser cannon.
is-alien-above = Interop.world-function("is_alien_above", 0, "boolean")
