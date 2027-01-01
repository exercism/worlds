Interop = require './interop'

# Moves the character one cell forward.
exports.move = ->
  Interop.exec 'move'
  return

# Turns the character 90 degrees to its left.
exports.turnLeft = ->
  Interop.exec 'turn_left'
  return

# Turns the character 90 degrees to its right.
exports.turnRight = ->
  Interop.exec 'turn_right'
  return

# Says whether the cell ahead of the character is free.
exports.canMove = ->
  (Interop.exec 'can_move') is 'true'

# Says whether the cell to the character's left is free.
exports.canTurnLeft = ->
  (Interop.exec 'can_turn_left') is 'true'

# Says whether the cell to the character's right is free.
exports.canTurnRight = ->
  (Interop.exec 'can_turn_right') is 'true'

