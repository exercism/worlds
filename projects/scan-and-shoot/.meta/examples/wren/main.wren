import "./space_invaders" for SpaceInvaders

while (true) {
  while (SpaceInvaders.isAlienAbove()) {
    SpaceInvaders.shoot()
  }
  SpaceInvaders.moveRight()
}
