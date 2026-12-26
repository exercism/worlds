local Interop = require("interop")

-- Moves the character one cell forward.
function move()
  Interop.exec("move")
end

-- Turns the character 90 degrees to its left.
function turn_left()
  Interop.exec("turn_left")
end

-- Turns the character 90 degrees to its right.
function turn_right()
  Interop.exec("turn_right")
end

-- Says whether the cell ahead of the character is free.
function can_move()
  local reply = Interop.exec("can_move")
  return reply == "true"
end

-- Says whether the cell to the character's left is free.
function can_turn_left()
  local reply = Interop.exec("can_turn_left")
  return reply == "true"
end

-- Says whether the cell to the character's right is free.
function can_turn_right()
  local reply = Interop.exec("can_turn_right")
  return reply == "true"
end
