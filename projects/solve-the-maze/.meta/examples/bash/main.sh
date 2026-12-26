source ./maze.sh

walk() {
  for ((i = 0; i < $1; i++)); do
    move
  done
}

walk 2
turn_left
walk 2
turn_left
walk 2
turn_right
walk 2
turn_right
walk 6
turn_left
walk 2
