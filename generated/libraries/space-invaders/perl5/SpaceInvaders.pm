package SpaceInvaders;

use strict;
use warnings;

use Exporter qw<import>;
use Interop;

our @EXPORT = qw<move_left move_right shoot is_alien_above>;

# Moves the laser cannon one position to the left.
sub move_left {
    Interop::exec('move_left');
    return;
}

# Moves the laser cannon one position to the right.
sub move_right {
    Interop::exec('move_right');
    return;
}

# Fires the laser upwards.
sub shoot {
    Interop::exec('shoot');
    return;
}

# Says whether an alien is above the laser cannon.
sub is_alien_above {
    return Interop::exec('is_alien_above') eq 'true';
}

1;
