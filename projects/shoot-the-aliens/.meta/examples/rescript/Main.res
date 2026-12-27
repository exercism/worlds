open SpaceInvaders

let shootAfter = steps => {
  for _ in 1 to steps {
    moveRight()
  }
  shoot()
}

[1, 2, 3, 3]->Array.forEach(shootAfter)
