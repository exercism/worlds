use strict;
use warnings;

use SpaceInvaders;

for my $steps ( 1, 2, 3, 3 ) {
    move_right() for 1 .. $steps;
    shoot();
}
