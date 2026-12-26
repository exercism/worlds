import type { World } from "../../core/world";
import { functions, Maze, type MazeSetup } from "./rules";
import { scenarios } from "./scenarios";

export const world: World<MazeSetup, Maze> = {
  slug: "maze",
  title: "Maze",
  blurb: "Guide a character through a maze, one step at a time.",
  functions,
  create: (setup) => new Maze(setup),
  scenarios
};
