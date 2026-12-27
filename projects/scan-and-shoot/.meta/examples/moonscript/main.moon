import is_alien_above, move_right, shoot from require "space_invaders"

while true
  while is_alien_above!
    shoot!
  move_right!
