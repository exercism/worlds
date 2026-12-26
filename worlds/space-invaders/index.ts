import type { World } from "../../core/world";
import { functions, SpaceInvaders, type SpaceInvadersSetup } from "./rules";
import { scenarios } from "./scenarios";

export const world: World<SpaceInvadersSetup, SpaceInvaders> = {
  slug: "space-invaders",
  title: "Space Invaders",
  blurb: "Move a laser cannon and shoot down the aliens above it.",
  functions,
  create: (setup) => new SpaceInvaders(setup),
  scenarios
};
