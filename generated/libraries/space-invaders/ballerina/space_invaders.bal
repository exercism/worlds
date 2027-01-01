// Moves the laser cannon one position to the left.
function moveLeft() {
    _ = execInterop("move_left");
}

// Moves the laser cannon one position to the right.
function moveRight() {
    _ = execInterop("move_right");
}

// Fires the laser upwards.
function shoot() {
    _ = execInterop("shoot");
}

// Says whether an alien is above the laser cannon.
function isAlienAbove() returns boolean {
    return execInterop("is_alien_above") == "true";
}
