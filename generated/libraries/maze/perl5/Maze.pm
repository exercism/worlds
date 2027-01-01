package Maze;

use strict;
use warnings;

use Exporter qw<import>;
use Interop;

our @EXPORT = qw<move turn_left turn_right can_move can_turn_left can_turn_right>;

# Moves the character one cell forward.
sub move {
    Interop::exec('move');
    return;
}

# Turns the character 90 degrees to its left.
sub turn_left {
    Interop::exec('turn_left');
    return;
}

# Turns the character 90 degrees to its right.
sub turn_right {
    Interop::exec('turn_right');
    return;
}

# Says whether the cell ahead of the character is free.
sub can_move {
    return Interop::exec('can_move') eq 'true';
}

# Says whether the cell to the character's left is free.
sub can_turn_left {
    return Interop::exec('can_turn_left') eq 'true';
}

# Says whether the cell to the character's right is free.
sub can_turn_right {
    return Interop::exec('can_turn_right') eq 'true';
}

1;
