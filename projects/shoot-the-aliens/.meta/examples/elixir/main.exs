import SpaceInvaders

for steps <- [1, 2, 3, 3] do
  for _ <- 1..steps, do: move_right()
  shoot()
end
