while (true) {
  while (spaceInvaders.isAlienAbove()) {
    spaceInvaders.shoot();
  }
  spaceInvaders.moveRight();
}
