unit module SpaceInvaders;

use Interop;

#| Moves the laser cannon one position to the left.
sub move-left(--> Nil) is export {
    Interop::exec('move_left')
}

#| Moves the laser cannon one position to the right.
sub move-right(--> Nil) is export {
    Interop::exec('move_right')
}

#| Fires the laser upwards.
sub shoot(--> Nil) is export {
    Interop::exec('shoot')
}

#| Says whether an alien is above the laser cannon.
sub is-alien-above(--> Bool) is export {
    Interop::exec('is_alien_above') eq 'true'
}
