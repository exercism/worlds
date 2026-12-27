import "maze"

def turn_around (w: *world) : *world =
  turn_left (turn_left w)

def step (w: *world) : *world =
  let (w, left) = can_turn_left w
  let (w, ahead) = can_move w
  let (w, right) = can_turn_right w
  let w =
    if left then turn_left w
    -- Keep going straight.
    else if ahead then w
    else if right then turn_right w
    else turn_around w
  in move w

-- The world stops the program when the character reaches the end of the maze.
entry main (w: *world) : *world =
  loop w while true do step w
