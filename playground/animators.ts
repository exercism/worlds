import type { CreateAnimator } from "../core/animator";
import { createAnimator as maze } from "../worlds/maze/animator";
import { createAnimator as spaceInvaders } from "../worlds/space-invaders/animator";

export const animators: Record<string, CreateAnimator<any>> = {
  maze,
  "space-invaders": spaceInvaders
};
