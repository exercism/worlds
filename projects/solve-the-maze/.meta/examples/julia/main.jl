include("maze.jl")

function walk(steps)
    for _ in 1:steps
        move()
    end
end

walk(2)
turn_left()
walk(2)
turn_left()
walk(2)
turn_right()
walk(2)
turn_right()
walk(6)
turn_left()
walk(2)
