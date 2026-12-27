source space_invaders.tcl

foreach steps {1 2 3 3} {
    for {set step 0} {$step < $steps} {incr step} {
        move_right
    }
    shoot
}
