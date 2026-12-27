{ move, turnLeft, turnRight } = require './maze'

walk = (steps) ->
  for i in [1..steps]
    move()
  return

walk 2
turnLeft()
walk 2
turnLeft()
walk 2
turnRight()
walk 2
turnRight()
walk 6
turnLeft()
walk 2
