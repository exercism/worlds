local Interop = require("interop")

-- Moves the laser cannon one position to the left.
function move_left()
  Interop.exec("move_left")
end

-- Moves the laser cannon one position to the right.
function move_right()
  Interop.exec("move_right")
end

-- Fires the laser upwards.
function shoot()
  Interop.exec("shoot")
end

-- Says whether an alien is above the laser cannon.
function is_alien_above()
  local reply = Interop.exec("is_alien_above")
  return reply == "true"
end
