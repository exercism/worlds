import move_right, shoot from require "space_invaders"

for steps in *{ 1, 2, 3, 3 }
  for _ = 1, steps
    move_right!
  shoot!
