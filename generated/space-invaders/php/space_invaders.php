<?php

declare(strict_types=1);

require_once __DIR__ . '/interop.php';

// Moves the laser cannon one position to the left.
function moveLeft(): void
{
    Interop::exec('move_left');
}

// Moves the laser cannon one position to the right.
function moveRight(): void
{
    Interop::exec('move_right');
}

// Fires the laser upwards.
function shoot(): void
{
    Interop::exec('shoot');
}

// Says whether an alien is above the laser cannon.
function isAlienAbove(): bool
{
    return Interop::exec('is_alien_above') === 'true';
}

