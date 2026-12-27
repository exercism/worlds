use Maze;

proc walk(steps: int) {
  for 1..steps {
    move();
  }
}

walk(2);
turnLeft();
walk(2);
turnLeft();
walk(2);
turnRight();
walk(2);
turnRight();
walk(6);
turnLeft();
walk(2);
