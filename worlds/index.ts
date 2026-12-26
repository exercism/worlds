// Every world's rules and scenarios. The animators are separate, because they need a page.

import type { World } from "../core/world";
import { world as maze } from "./maze";
import { world as spaceInvaders } from "./space-invaders";

export const worlds: Record<string, World> = {
  [maze.slug]: maze,
  [spaceInvaders.slug]: spaceInvaders
};
