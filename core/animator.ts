// What a world's animator gives the player. An animator runs only in the browser.

import type { CallEvent } from "./result";

export interface Animation {
  target: Element;
  keyframes: Keyframe[] | PropertyIndexedKeyframes;
  duration: number;
  // Milliseconds after the start of the step. Zero if left out.
  at?: number;
  easing?: string;
}

export interface Drawn {
  // How long the step takes before the next one starts. Its animations may run on after that.
  duration: number;
  animations: Animation[];
}

export interface Animator {
  step(call: CallEvent): Drawn | null;
}

// Draws the starting state into the stage, and returns what turns each call into animations.
export type CreateAnimator<Initial> = (stage: HTMLElement, initial: Initial) => Animator;
