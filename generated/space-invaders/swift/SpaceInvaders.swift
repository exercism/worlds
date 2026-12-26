// Each function's last parameter fills itself in with the line of the code that calls it.

/// Moves the laser cannon one position to the left.
func moveLeft(line: Int = #line) {
    Interop.exec("move_left", line: line)
}

/// Moves the laser cannon one position to the right.
func moveRight(line: Int = #line) {
    Interop.exec("move_right", line: line)
}

/// Fires the laser upwards.
func shoot(line: Int = #line) {
    Interop.exec("shoot", line: line)
}

/// Says whether an alien is above the laser cannon.
func isAlienAbove(line: Int = #line) -> Bool {
    return Interop.exec("is_alien_above", line: line) == "true"
}
