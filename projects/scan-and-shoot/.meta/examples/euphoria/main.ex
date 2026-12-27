include space_invaders.e

while 1 do
    while is_alien_above() do
        shoot()
    end while
    move_right()
end while
