import "./space_invaders" for SpaceInvaders

for (steps in [1, 2, 3, 3]) {
  for (step in 1..steps) {
    SpaceInvaders.moveRight()
  }
  SpaceInvaders.shoot()
}
