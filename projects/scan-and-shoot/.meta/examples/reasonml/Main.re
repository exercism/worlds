open SpaceInvaders;

while (true) {
  while (isAlienAbove()) {
    shoot();
  };
  moveRight();
};
