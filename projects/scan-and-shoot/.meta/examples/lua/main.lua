require("space_invaders")

while true do
  while is_alien_above() do
    shoot()
  end
  move_right()
end
