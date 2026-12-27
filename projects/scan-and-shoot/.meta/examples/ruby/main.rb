require_relative "space_invaders"

loop do
  SpaceInvaders.shoot while SpaceInvaders.alien_above?
  SpaceInvaders.move_right
end
