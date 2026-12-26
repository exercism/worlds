import type { Check } from "../../../core/world";
import type { SpaceInvaders } from "../rules";

export const shotEveryAlien: Check<SpaceInvaders> = (game) =>
  game.allShot()
    ? { passed: true, message: "You shot down all the aliens." }
    : { passed: false, message: "You didn't shoot down all the aliens." };
