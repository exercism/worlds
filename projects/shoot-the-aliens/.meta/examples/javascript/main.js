for (const steps of [1, 2, 3, 3]) {
  for (let i = 0; i < steps; i++) {
    spaceInvaders.moveRight();
  }
  spaceInvaders.shoot();
}
