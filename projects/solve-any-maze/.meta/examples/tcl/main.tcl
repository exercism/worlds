source maze.tcl

while {true} {
    if {[can_turn_left]} {
        turn_left
    } elseif {[can_move]} {
        # Keep going straight.
    } elseif {[can_turn_right]} {
        turn_right
    } else {
        turn_left
        turn_left
    }

    move
}
