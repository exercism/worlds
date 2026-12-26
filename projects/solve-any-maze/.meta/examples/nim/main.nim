import maze

while true:
  if canTurnLeft():
    turnLeft()
  elif canMove():
    discard # Keep going straight.
  elif canTurnRight():
    turnRight()
  else:
    turnLeft()
    turnLeft()

  move()
