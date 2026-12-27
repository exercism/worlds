import move, turn_left, turn_right from require "maze"

walk = (steps) ->
  for _ = 1, steps
    move!

walk 2
turn_left!
walk 2
turn_left!
walk 2
turn_right!
walk 2
turn_right!
walk 6
turn_left!
walk 2
