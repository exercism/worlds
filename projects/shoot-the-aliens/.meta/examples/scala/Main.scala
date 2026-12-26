@main def main(): Unit =
  for steps <- List(1, 2, 3, 3) do
    for _ <- 1 to steps do
      moveRight()
    shoot()
