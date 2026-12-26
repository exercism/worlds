<?php

declare(strict_types=1);

require_once __DIR__ . '/maze.php';

function walk(int $steps): void
{
    for ($i = 0; $i < $steps; $i++) {
        move();
    }
}

walk(2);
turnLeft();
walk(2);
turnLeft();
walk(2);
turnRight();
walk(2);
turnRight();
walk(6);
turnLeft();
walk(2);
