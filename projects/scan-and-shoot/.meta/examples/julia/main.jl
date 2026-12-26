include("space_invaders.jl")

while true
    while is_alien_above()
        shoot()
    end
    move_right()
end
