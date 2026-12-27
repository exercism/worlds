//! Bring these functions into your code with `use crate::space_invaders::*;`.
//! Each function has a twin that ends in `_at` and takes the line of the call.
//! The build writes the twin in place of each call in your code, so every call carries its line.

use crate::interop;

/// Moves the laser cannon one position to the left.
pub fn move_left() {
    move_left_at(0)
}

pub fn move_left_at(line: u32) {
    interop::exec("move_left", line, array![].span());
}

/// Moves the laser cannon one position to the right.
pub fn move_right() {
    move_right_at(0)
}

pub fn move_right_at(line: u32) {
    interop::exec("move_right", line, array![].span());
}

/// Fires the laser upwards.
pub fn shoot() {
    shoot_at(0)
}

pub fn shoot_at(line: u32) {
    interop::exec("shoot", line, array![].span());
}

/// Says whether an alien is above the laser cannon.
pub fn is_alien_above() -> bool {
    is_alien_above_at(0)
}

pub fn is_alien_above_at(line: u32) -> bool {
    interop::to_bool(interop::exec("is_alien_above", line, array![].span()))
}
