open Maze;

let walk = steps =>
  for (_ in 1 to steps) {
    move();
  };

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
