Interop = require "interop"

-- Moves the laser cannon one position to the left.
move_left = ->
  Interop.exec "move_left"
  return

-- Moves the laser cannon one position to the right.
move_right = ->
  Interop.exec "move_right"
  return

-- Fires the laser upwards.
shoot = ->
  Interop.exec "shoot"
  return

-- Says whether an alien is above the laser cannon.
is_alien_above = ->
  reply = Interop.exec "is_alien_above"
  reply == "true"

{ :move_left, :move_right, :shoot, :is_alien_above }
