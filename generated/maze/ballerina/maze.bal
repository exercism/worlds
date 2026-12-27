// Moves the character one cell forward.
function move() {
    _ = execInterop("move");
}

// Turns the character 90 degrees to its left.
function turnLeft() {
    _ = execInterop("turn_left");
}

// Turns the character 90 degrees to its right.
function turnRight() {
    _ = execInterop("turn_right");
}

// Says whether the cell ahead of the character is free.
function canMove() returns boolean {
    return execInterop("can_move") == "true";
}

// Says whether the cell to the character's left is free.
function canTurnLeft() returns boolean {
    return execInterop("can_turn_left") == "true";
}

// Says whether the cell to the character's right is free.
function canTurnRight() returns boolean {
    return execInterop("can_turn_right") == "true";
}
