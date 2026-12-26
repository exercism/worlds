use strict;
use warnings;

use Maze;

while (1) {
    if ( can_turn_left() ) {
        turn_left();
    }
    elsif ( can_move() ) {
        # Keep going straight.
    }
    elsif ( can_turn_right() ) {
        turn_right();
    }
    else {
        turn_left();
        turn_left();
    }

    move();
}
