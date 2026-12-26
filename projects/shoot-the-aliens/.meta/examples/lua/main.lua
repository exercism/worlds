require("space_invaders")

for _, steps in ipairs({ 1, 2, 3, 3 }) do
  for _ = 1, steps do
    move_right()
  end
  shoot()
end
