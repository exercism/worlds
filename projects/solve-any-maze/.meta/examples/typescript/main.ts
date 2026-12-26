import { canMove, canTurnLeft, canTurnRight, move, turnLeft, turnRight } from "./maze.ts";

while (true) {
  if (canTurnLeft()) {
    turnLeft();
  } else if (canMove()) {
    // Keep going straight.
  } else if (canTurnRight()) {
    turnRight();
  } else {
    turnLeft();
    turnLeft();
  }

  move();
}
