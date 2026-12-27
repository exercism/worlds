function walk(steps) {
  for (let i = 0; i < steps; i++) {
    maze.move();
  }
}

walk(2);
maze.turnLeft();
walk(2);
maze.turnLeft();
walk(2);
maze.turnRight();
walk(2);
maze.turnRight();
walk(6);
maze.turnLeft();
walk(2);
