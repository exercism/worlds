import { isAlienAbove, moveRight, shoot } from "./space_invaders.ts";

while (true) {
  while (isAlienAbove()) {
    shoot();
  }
  moveRight();
}
