import "space_invaders"

def move_right_by (steps: i64) (w: *world) : *world =
  loop w for _step < steps do move_right w

entry main (w: *world) : *world =
  loop w for steps in [1, 2, 3, 3] do
    shoot (move_right_by steps w)
