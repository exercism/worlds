import can_move, can_turn_left, can_turn_right, move, turn_left, turn_right from require "maze"

while true
  if can_turn_left!
    turn_left!
  elseif not can_move!
    if can_turn_right!
      turn_right!
    else
      turn_left!
      turn_left!

  move!
