{ canMove, canTurnLeft, canTurnRight, move, turnLeft, turnRight } = require './maze'

loop
  if canTurnLeft()
    turnLeft()
  else if canMove()
    # Keep going straight.
  else if canTurnRight()
    turnRight()
  else
    turnLeft()
    turnLeft()

  move()
