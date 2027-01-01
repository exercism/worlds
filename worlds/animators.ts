// Every world's drawing code. It runs only in a page, so it is kept apart from the rules in index.ts.

import type { CreateAnimator } from "../core/animator";
import { createAnimator as maze } from "./maze/animator";
import { createAnimator as spaceInvaders } from "./space-invaders/animator";

export const animators: Record<string, CreateAnimator<any>> = {
  maze,
  "space-invaders": spaceInvaders
};
