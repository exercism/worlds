include file("maze.arr")

fun walk(steps):
  for each(i from range(0, steps)):
    move()
  end
end

walk(2)
turn-left()
walk(2)
turn-left()
walk(2)
turn-right()
walk(2)
turn-right()
walk(6)
turn-left()
walk(2)
