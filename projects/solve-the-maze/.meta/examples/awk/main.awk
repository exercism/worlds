@include "maze"

function walk(steps,    i) {
  for (i = 0; i < steps; i++)
    move()
}

BEGIN {
  walk(2)
  turn_left()
  walk(2)
  turn_left()
  walk(2)
  turn_right()
  walk(2)
  turn_right()
  walk(6)
  turn_left()
  walk(2)
}
