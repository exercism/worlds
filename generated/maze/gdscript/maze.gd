extends "interop.gd"


# Moves the character one cell forward.
func move() -> void:
	exec_interop("move", [])


# Turns the character 90 degrees to its left.
func turn_left() -> void:
	exec_interop("turn_left", [])


# Turns the character 90 degrees to its right.
func turn_right() -> void:
	exec_interop("turn_right", [])


# Says whether the cell ahead of the character is free.
func can_move() -> bool:
	return exec_interop("can_move", []) == "true"


# Says whether the cell to the character's left is free.
func can_turn_left() -> bool:
	return exec_interop("can_turn_left", []) == "true"


# Says whether the cell to the character's right is free.
func can_turn_right() -> bool:
	return exec_interop("can_turn_right", []) == "true"
