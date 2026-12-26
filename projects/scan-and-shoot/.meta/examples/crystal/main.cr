require "./space_invaders"

loop do
  while alien_above?
    shoot
  end
  move_right
end
