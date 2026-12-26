// Each function's last parameter fills itself in with the line of the code that calls it.

/// Moves the character one cell forward.
func move(line: Int = #line) {
    Interop.exec("move", line: line)
}

/// Turns the character 90 degrees to its left.
func turnLeft(line: Int = #line) {
    Interop.exec("turn_left", line: line)
}

/// Turns the character 90 degrees to its right.
func turnRight(line: Int = #line) {
    Interop.exec("turn_right", line: line)
}

/// Says whether the cell ahead of the character is free.
func canMove(line: Int = #line) -> Bool {
    return Interop.exec("can_move", line: line) == "true"
}

/// Says whether the cell to the character's left is free.
func canTurnLeft(line: Int = #line) -> Bool {
    return Interop.exec("can_turn_left", line: line) == "true"
}

/// Says whether the cell to the character's right is free.
func canTurnRight(line: Int = #line) -> Bool {
    return Interop.exec("can_turn_right", line: line) == "true"
}
