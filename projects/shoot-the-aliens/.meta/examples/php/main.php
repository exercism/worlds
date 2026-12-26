<?php

declare(strict_types=1);

require_once __DIR__ . '/space_invaders.php';

foreach ([1, 2, 3, 3] as $steps) {
    for ($i = 0; $i < $steps; $i++) {
        moveRight();
    }
    shoot();
}
