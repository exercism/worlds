require("maze")

local function walk(steps)
  for _ = 1, steps do
    move()
  end
end

walk(2)
turn_left()
walk(2)
turn_left()
walk(2)
turn_right()
walk(2)
turn_right()
walk(6)
turn_left()
walk(2)
