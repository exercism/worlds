include("interop.jl")

module SpaceInvaders

import ..Interop

export move_left, move_right, shoot, is_alien_above

# Moves the laser cannon one position to the left.
function move_left()
    Interop.exec("move_left")
    nothing
end

# Moves the laser cannon one position to the right.
function move_right()
    Interop.exec("move_right")
    nothing
end

# Fires the laser upwards.
function shoot()
    Interop.exec("shoot")
    nothing
end

# Says whether an alien is above the laser cannon.
function is_alien_above()
    Interop.exec("is_alien_above") == "true"
end

end

using .SpaceInvaders
