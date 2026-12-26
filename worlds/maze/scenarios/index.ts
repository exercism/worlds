import type { Scenario } from "../../../core/world";
import type { Maze, MazeSetup } from "../rules";
import { reachedTheTarget } from "./checks";

export const firstMaze: Scenario<MazeSetup, Maze> = {
  slug: "first-maze",
  name: "The first maze",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [2, 1, 0, 0, 0, 1, 0],
      [0, 1, 0, 1, 0, 1, 1],
      [0, 0, 0, 1, 0, 0, 0],
      [0, 1, 1, 1, 0, 1, 1],
      [0, 0, 1, 0, 0, 1, 0],
      [1, 1, 1, 1, 0, 1, 1],
      [0, 0, 0, 0, 0, 0, 3]
    ],
    row: 0,
    col: 0,
    direction: "down"
  },
  checks: [reachedTheTarget]
};

export const straightDown: Scenario<MazeSetup, Maze> = {
  slug: "straight-down",
  name: "Straight down",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [1, 1, 1, 1, 2, 1, 1],
      [1, 1, 1, 1, 0, 1, 1],
      [1, 1, 1, 1, 0, 1, 1],
      [1, 1, 1, 1, 0, 1, 1],
      [1, 1, 1, 1, 0, 1, 1],
      [1, 1, 1, 1, 0, 1, 1],
      [1, 1, 1, 1, 3, 1, 1]
    ],
    row: 0,
    col: 4,
    direction: "down"
  },
  checks: [reachedTheTarget]
};

export const leftTurn: Scenario<MazeSetup, Maze> = {
  slug: "left-turn",
  name: "A left turn",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [2, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 0, 0, 0, 0, 0, 0, 0, 3],
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1]
    ],
    row: 0,
    col: 0,
    direction: "down"
  },
  checks: [reachedTheTarget]
};

export const rightTurn: Scenario<MazeSetup, Maze> = {
  slug: "right-turn",
  name: "A right turn",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 2],
      [1, 1, 1, 1, 1, 1, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 0],
      [3, 0, 0, 0, 0, 0, 0, 0, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1]
    ],
    row: 0,
    col: 8,
    direction: "down"
  },
  checks: [reachedTheTarget]
};

export const forks: Scenario<MazeSetup, Maze> = {
  slug: "forks",
  name: "Forks and fire",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [2, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0, 0, 0, 0, 3],
      [0, 1, 1, 1, 0, 1, 1, 1, 1],
      [0, 1, 1, 1, 0, 1, 1, 1, 1],
      [0, 0, 0, 0, 0, 1, 1, 1, 1],
      [1, 4, 1, 1, 4, 1, 1, 1, 1],
      [1, 4, 4, 4, 4, 1, 1, 1, 1],
      [1, 1, 1, 1, 4, 1, 1, 1, 1]
    ],
    row: 0,
    col: 0,
    direction: "down"
  },
  checks: [reachedTheTarget]
};

export const deadEnds: Scenario<MazeSetup, Maze> = {
  slug: "dead-ends",
  name: "Dead ends",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [1, 1, 1, 2, 1, 1, 1, 1, 1],
      [1, 1, 1, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 0, 1, 1, 1, 1, 1],
      [1, 4, 4, 0, 1, 1, 0, 1, 1],
      [1, 4, 1, 0, 1, 1, 0, 1, 1],
      [1, 4, 4, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 0, 1, 1, 1, 1, 1],
      [3, 0, 0, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 0, 1, 1, 1, 1, 1]
    ],
    row: 0,
    col: 3,
    direction: "down"
  },
  checks: [reachedTheTarget]
};

export const winding: Scenario<MazeSetup, Maze> = {
  slug: "winding",
  name: "A winding maze",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [2, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 0, 0, 1, 1, 1, 1],
      [0, 1, 1, 1, 0, 0, 0, 0, 1],
      [0, 1, 1, 0, 0, 1, 0, 1, 1],
      [0, 1, 1, 1, 0, 1, 0, 1, 1],
      [0, 0, 0, 0, 0, 1, 0, 0, 1],
      [1, 4, 1, 1, 0, 1, 1, 0, 1],
      [1, 4, 4, 4, 0, 1, 0, 0, 1],
      [1, 1, 1, 1, 3, 1, 1, 1, 1]
    ],
    row: 0,
    col: 0,
    direction: "down"
  },
  checks: [reachedTheTarget]
};

export const scenarios = [firstMaze, straightDown, leftTurn, rightTurn, forks, deadEnds, winding];
