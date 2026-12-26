import { moveRight, shoot } from "./space_invaders.ts";

for (const steps of [1, 2, 3, 3]) {
  for (let i = 0; i < steps; i++) {
    moveRight();
  }
  shoot();
}
