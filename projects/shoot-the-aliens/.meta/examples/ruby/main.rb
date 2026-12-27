require_relative "space_invaders"

[1, 2, 3, 3].each do |steps|
  steps.times { SpaceInvaders.move_right }
  SpaceInvaders.shoot
end
