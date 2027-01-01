Interop = require "interop"

-- Moves the character one cell forward.
move = ->
  Interop.exec "move"
  return

-- Turns the character 90 degrees to its left.
turn_left = ->
  Interop.exec "turn_left"
  return

-- Turns the character 90 degrees to its right.
turn_right = ->
  Interop.exec "turn_right"
  return

-- Says whether the cell ahead of the character is free.
can_move = ->
  reply = Interop.exec "can_move"
  reply == "true"

-- Says whether the cell to the character's left is free.
can_turn_left = ->
  reply = Interop.exec "can_turn_left"
  reply == "true"

-- Says whether the cell to the character's right is free.
can_turn_right = ->
  reply = Interop.exec "can_turn_right"
  reply == "true"

{ :move, :turn_left, :turn_right, :can_move, :can_turn_left, :can_turn_right }
