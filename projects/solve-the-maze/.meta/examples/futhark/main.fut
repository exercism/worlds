import "maze"

def walk (steps: i64) (w: *world) : *world =
  loop w for _step < steps do move w

entry main (w: *world) : *world =
  let w = walk 2 w
  let w = turn_left w
  let w = walk 2 w
  let w = turn_left w
  let w = walk 2 w
  let w = turn_right w
  let w = walk 2 w
  let w = turn_right w
  let w = walk 6 w
  let w = turn_left w
  in walk 2 w
