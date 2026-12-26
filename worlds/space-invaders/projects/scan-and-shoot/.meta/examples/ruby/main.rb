require_relative "space_invaders"

loop do
  shoot while alien_above?
  move_right
end
