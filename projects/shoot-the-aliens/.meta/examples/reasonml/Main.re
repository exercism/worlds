open SpaceInvaders;

let shootAfter = steps => {
  for (_ in 1 to steps) {
    moveRight();
  };
  shoot();
};

List.iter(shootAfter, [1, 2, 3, 3]);
