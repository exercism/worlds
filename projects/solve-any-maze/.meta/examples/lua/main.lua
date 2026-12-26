require("maze")

while true do
  if can_turn_left() then
    turn_left()
  elseif can_move() then
    -- Keep going straight.
  elseif can_turn_right() then
    turn_right()
  else
    turn_left()
    turn_left()
  end

  move()
end
