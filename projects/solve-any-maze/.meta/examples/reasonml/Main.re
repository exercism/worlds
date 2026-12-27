open Maze;

let turnAround = () => {
  turnLeft();
  turnLeft();
};

while (true) {
  if (canTurnLeft()) {
    turnLeft();
  } else if (canMove()) {
    (); // Keep going straight.
  } else if (canTurnRight()) {
    turnRight();
  } else {
    turnAround();
  };

  move();
};
