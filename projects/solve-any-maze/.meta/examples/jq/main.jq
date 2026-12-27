include "maze";

def turn:
  if can_turn_left then turn_left
  elif can_move then .  # Keep going straight.
  elif can_turn_right then turn_right
  else turn_left | turn_left
  end;

def solve: turn | move | solve;

solve
