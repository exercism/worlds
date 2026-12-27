@include "maze"

BEGIN {
  while (1) {
    if (can_turn_left()) {
      turn_left()
    } else if (can_move()) {
      # Keep going straight.
    } else if (can_turn_right()) {
      turn_right()
    } else {
      turn_left()
      turn_left()
    }

    move()
  }
}
