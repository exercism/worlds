source maze.tcl

proc walk {steps} {
    for {set step 0} {$step < $steps} {incr step} {
        move
    }
}

walk 2
turn_left
walk 2
turn_left
walk 2
turn_right
walk 2
turn_right
walk 6
turn_left
walk 2
