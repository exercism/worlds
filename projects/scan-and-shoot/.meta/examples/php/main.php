<?php

declare(strict_types=1);

require_once __DIR__ . '/space_invaders.php';

while (true) {
    while (isAlienAbove()) {
        shoot();
    }
    moveRight();
}
