import type { Check } from "../../../core/world";
import type { Maze } from "../rules";

export const reachedTheTarget: Check<Maze> = (maze) =>
  maze.atTarget()
    ? { passed: true, message: "You reached the end of the maze." }
    : { passed: false, message: "You didn't reach the end of the maze." };
