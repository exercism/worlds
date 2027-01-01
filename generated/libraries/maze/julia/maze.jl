include("interop.jl")

module Maze

import ..Interop

export move, turn_left, turn_right, can_move, can_turn_left, can_turn_right

# Moves the character one cell forward.
function move()
    Interop.exec("move")
    nothing
end

# Turns the character 90 degrees to its left.
function turn_left()
    Interop.exec("turn_left")
    nothing
end

# Turns the character 90 degrees to its right.
function turn_right()
    Interop.exec("turn_right")
    nothing
end

# Says whether the cell ahead of the character is free.
function can_move()
    Interop.exec("can_move") == "true"
end

# Says whether the cell to the character's left is free.
function can_turn_left()
    Interop.exec("can_turn_left") == "true"
end

# Says whether the cell to the character's right is free.
function can_turn_right()
    Interop.exec("can_turn_right") == "true"
end

end

using .Maze
