include interop.e

-- Moves the laser cannon one position to the left.
public function move_left()
    interop:exec("move_left")
    return 0
end function

-- Moves the laser cannon one position to the right.
public function move_right()
    interop:exec("move_right")
    return 0
end function

-- Fires the laser upwards.
public function shoot()
    interop:exec("shoot")
    return 0
end function

-- Says whether an alien is above the laser cannon.
public function is_alien_above()
    return equal(interop:exec("is_alien_above"), "true")
end function
