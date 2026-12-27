Interop = require './interop'

# Moves the laser cannon one position to the left.
exports.moveLeft = ->
  Interop.exec 'move_left'
  return

# Moves the laser cannon one position to the right.
exports.moveRight = ->
  Interop.exec 'move_right'
  return

# Fires the laser upwards.
exports.shoot = ->
  Interop.exec 'shoot'
  return

# Says whether an alien is above the laser cannon.
exports.isAlienAbove = ->
  (Interop.exec 'is_alien_above') is 'true'

