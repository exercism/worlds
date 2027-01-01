module space_invaders

import interop

// Each function has a twin that ends in "_at" and takes the line of the call.
// The build writes the twin in place of each call in your code, so every call carries its line.

// Moves the laser cannon one position to the left.
pub fn move_left() {
	move_left_at(0)
}

pub fn move_left_at(line int) {
	interop.exec('move_left', line)
}

// Moves the laser cannon one position to the right.
pub fn move_right() {
	move_right_at(0)
}

pub fn move_right_at(line int) {
	interop.exec('move_right', line)
}

// Fires the laser upwards.
pub fn shoot() {
	shoot_at(0)
}

pub fn shoot_at(line int) {
	interop.exec('shoot', line)
}

// Says whether an alien is above the laser cannon.
pub fn is_alien_above() bool {
	return is_alien_above_at(0)
}

pub fn is_alien_above_at(line int) bool {
	return interop.exec('is_alien_above', line) == 'true'
}
