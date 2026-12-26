<?php

declare(strict_types=1);

require_once __DIR__ . '/interop.php';

// Moves the character one cell forward.
function move(): void
{
    Interop::exec('move');
}

// Turns the character 90 degrees to its left.
function turnLeft(): void
{
    Interop::exec('turn_left');
}

// Turns the character 90 degrees to its right.
function turnRight(): void
{
    Interop::exec('turn_right');
}

// Says whether the cell ahead of the character is free.
function canMove(): bool
{
    return Interop::exec('can_move') === 'true';
}

// Says whether the cell to the character's left is free.
function canTurnLeft(): bool
{
    return Interop::exec('can_turn_left') === 'true';
}

// Says whether the cell to the character's right is free.
function canTurnRight(): bool
{
    return Interop::exec('can_turn_right') === 'true';
}

