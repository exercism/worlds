import "space_invaders"

entry main (w: *world) : *world =
  -- Write your solution here.
  let w = move_right w
  in w
