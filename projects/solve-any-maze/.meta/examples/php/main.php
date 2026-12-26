<?php

declare(strict_types=1);

require_once __DIR__ . '/maze.php';

while (true) {
    if (canTurnLeft()) {
        turnLeft();
    } elseif (canMove()) {
        // Keep going straight.
    } elseif (canTurnRight()) {
        turnRight();
    } else {
        turnLeft();
        turnLeft();
    }

    move();
}
