include("space_invaders.jl")

for steps in [1, 2, 3, 3]
    for _ in 1:steps
        move_right()
    end
    shoot()
end
