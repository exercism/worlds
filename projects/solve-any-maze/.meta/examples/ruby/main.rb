require_relative "maze"

loop do
  if can_turn_left?
    turn_left
  elsif can_move?
    # Keep going straight.
  elsif can_turn_right?
    turn_right
  else
    2.times { turn_left }
  end

  move
end
