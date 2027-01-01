source [file join [file dirname [info script]] interop.tcl]

# Moves the character one cell forward.
proc move {} {
    Interop::exec move
    return
}

# Turns the character 90 degrees to its left.
proc turn_left {} {
    Interop::exec turn_left
    return
}

# Turns the character 90 degrees to its right.
proc turn_right {} {
    Interop::exec turn_right
    return
}

# Says whether the cell ahead of the character is free.
proc can_move {} {
    return [expr {[Interop::exec can_move] eq "true"}]
}

# Says whether the cell to the character's left is free.
proc can_turn_left {} {
    return [expr {[Interop::exec can_turn_left] eq "true"}]
}

# Says whether the cell to the character's right is free.
proc can_turn_right {} {
    return [expr {[Interop::exec can_turn_right] eq "true"}]
}

