use maze.nu *

loop {
  if (can-turn-left) {
    turn-left
  } else if (can-move) {
    # Keep going straight.
  } else if (can-turn-right) {
    turn-right
  } else {
    turn-left
    turn-left
  }

  move
}
