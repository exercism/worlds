import "maze"

entry main (w: *world) : *world =
  -- Write your solution here.
  let w = move w
  let w = move w
  let w = turn_left w
  in w
