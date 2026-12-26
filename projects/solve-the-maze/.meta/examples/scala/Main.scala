def walk(steps: Int): Unit =
  for _ <- 1 to steps do
    move()

@main def main(): Unit =
  walk(2)
  turnLeft()
  walk(2)
  turnLeft()
  walk(2)
  turnRight()
  walk(2)
  turnRight()
  walk(6)
  turnLeft()
  walk(2)
