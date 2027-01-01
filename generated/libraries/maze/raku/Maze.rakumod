unit module Maze;

use Interop;

#| Moves the character one cell forward.
sub move(--> Nil) is export {
    Interop::exec('move')
}

#| Turns the character 90 degrees to its left.
sub turn-left(--> Nil) is export {
    Interop::exec('turn_left')
}

#| Turns the character 90 degrees to its right.
sub turn-right(--> Nil) is export {
    Interop::exec('turn_right')
}

#| Says whether the cell ahead of the character is free.
sub can-move(--> Bool) is export {
    Interop::exec('can_move') eq 'true'
}

#| Says whether the cell to the character's left is free.
sub can-turn-left(--> Bool) is export {
    Interop::exec('can_turn_left') eq 'true'
}

#| Says whether the cell to the character's right is free.
sub can-turn-right(--> Bool) is export {
    Interop::exec('can_turn_right') eq 'true'
}
