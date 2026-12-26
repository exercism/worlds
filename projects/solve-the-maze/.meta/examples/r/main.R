source("maze.R")

walk <- function(steps) {
  for (step in seq_len(steps)) {
    move()
  }
}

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
