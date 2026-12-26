require_relative "space_invaders"

[1, 2, 3, 3].each do |steps|
  steps.times { move_right }
  shoot
end
