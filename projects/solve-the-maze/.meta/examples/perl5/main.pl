use strict;
use warnings;

use Maze;

sub walk {
    my ($steps) = @_;
    move() for 1 .. $steps;
    return;
}

walk(2);
turn_left();
walk(2);
turn_left();
walk(2);
turn_right();
walk(2);
turn_right();
walk(6);
turn_left();
walk(2);
