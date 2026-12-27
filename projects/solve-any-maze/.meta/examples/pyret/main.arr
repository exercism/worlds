include file("maze.arr")

fun turn-around() block:
  turn-left()
  turn-left()
end

fun step() block:
  if can-turn-left():
    turn-left()
  else if can-move():
    # Keep going straight.
    nothing
  else if can-turn-right():
    turn-right()
  else:
    turn-around()
  end
  move()
end

# Pyret has no loops that run forever, so the function calls itself.
# The run ends when the character reaches the green cell.
fun solve() block:
  step()
  solve()
end

solve()
