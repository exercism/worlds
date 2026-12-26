use strict;
use warnings;

use SpaceInvaders;

while (1) {
    while ( is_alien_above() ) {
        shoot();
    }
    move_right();
}
