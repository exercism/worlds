import { move, turnLeft, turnRight } from "./maze.ts";

function walk(steps: number): void {
  for (let i = 0; i < steps; i++) {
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
