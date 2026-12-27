module space_invaders;

import interop;

// Each function's last parameter fills itself in with the line of the code that calls it.

/// Moves the laser cannon one position to the left.
void moveLeft(Caller at = Caller.here())
{
    interop.exec("move_left", at);
}

/// Moves the laser cannon one position to the right.
void moveRight(Caller at = Caller.here())
{
    interop.exec("move_right", at);
}

/// Fires the laser upwards.
void shoot(Caller at = Caller.here())
{
    interop.exec("shoot", at);
}

/// Says whether an alien is above the laser cannon.
bool isAlienAbove(Caller at = Caller.here())
{
    return interop.exec("is_alien_above", at) == "true";
}
