import "./maze" for Maze

while (true) {
  if (Maze.canTurnLeft()) {
    Maze.turnLeft()
  } else if (Maze.canMove()) {
    // Keep going straight.
  } else if (Maze.canTurnRight()) {
    Maze.turnRight()
  } else {
    Maze.turnLeft()
    Maze.turnLeft()
  }

  Maze.move()
}
