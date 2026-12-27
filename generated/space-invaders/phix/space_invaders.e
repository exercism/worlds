include interop.e

-- Moves the laser cannon one position to the left.
global procedure move_left()
    {} = interop:exec("move_left")
end procedure

-- Moves the laser cannon one position to the right.
global procedure move_right()
    {} = interop:exec("move_right")
end procedure

-- Fires the laser upwards.
global procedure shoot()
    {} = interop:exec("shoot")
end procedure

-- Says whether an alien is above the laser cannon.
global function is_alien_above()
    return interop:exec("is_alien_above") = "true"
end function
