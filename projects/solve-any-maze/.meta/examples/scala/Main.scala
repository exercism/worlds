@main def main(): Unit =
  while true do
    if canTurnLeft() then
      turnLeft()
    else if canMove() then
      () // Keep going straight.
    else if canTurnRight() then
      turnRight()
    else
      turnLeft()
      turnLeft()

    move()
