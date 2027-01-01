source [file join [file dirname [info script]] interop.tcl]

# Moves the laser cannon one position to the left.
proc move_left {} {
    Interop::exec move_left
    return
}

# Moves the laser cannon one position to the right.
proc move_right {} {
    Interop::exec move_right
    return
}

# Fires the laser upwards.
proc shoot {} {
    Interop::exec shoot
    return
}

# Says whether an alien is above the laser cannon.
proc is_alien_above {} {
    return [expr {[Interop::exec is_alien_above] eq "true"}]
}

