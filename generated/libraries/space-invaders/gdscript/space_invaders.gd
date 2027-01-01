extends "interop.gd"


# Moves the laser cannon one position to the left.
func move_left() -> void:
	exec_interop("move_left", [])


# Moves the laser cannon one position to the right.
func move_right() -> void:
	exec_interop("move_right", [])


# Fires the laser upwards.
func shoot() -> void:
	exec_interop("shoot", [])


# Says whether an alien is above the laser cannon.
func is_alien_above() -> bool:
	return exec_interop("is_alien_above", []) == "true"
