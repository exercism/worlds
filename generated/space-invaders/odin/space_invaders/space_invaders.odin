package space_invaders

import "../interop"

// Each procedure's last parameter fills itself in with the place in the code that calls it.

// Moves the laser cannon one position to the left.
move_left :: proc(loc := #caller_location) {
	interop.exec("move_left", loc)
}

// Moves the laser cannon one position to the right.
move_right :: proc(loc := #caller_location) {
	interop.exec("move_right", loc)
}

// Fires the laser upwards.
shoot :: proc(loc := #caller_location) {
	interop.exec("shoot", loc)
}

// Says whether an alien is above the laser cannon.
is_alien_above :: proc(loc := #caller_location) -> bool {
	return interop.exec("is_alien_above", loc) == "true"
}
