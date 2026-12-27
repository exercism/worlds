source space_invaders.tcl

while {true} {
    while {[is_alien_above]} {
        shoot
    }
    move_right
}
