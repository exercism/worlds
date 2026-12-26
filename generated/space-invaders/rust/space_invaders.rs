#![allow(dead_code)]

#[path = "interop.rs"]
mod interop;

/// Moves the laser cannon one position to the left.
#[track_caller]
pub fn move_left() {
    interop::exec("move_left", &[]);
}

/// Moves the laser cannon one position to the right.
#[track_caller]
pub fn move_right() {
    interop::exec("move_right", &[]);
}

/// Fires the laser upwards.
#[track_caller]
pub fn shoot() {
    interop::exec("shoot", &[]);
}

/// Says whether an alien is above the laser cannon.
#[track_caller]
pub fn is_alien_above() -> bool {
    interop::exec("is_alien_above", &[]) == "true"
}
