import "./maze" for Maze

var walk = Fn.new {|steps|
  for (step in 1..steps) {
    Maze.move()
  }
}

walk.call(2)
Maze.turnLeft()
walk.call(2)
Maze.turnLeft()
walk.call(2)
Maze.turnRight()
walk.call(2)
Maze.turnRight()
walk.call(6)
Maze.turnLeft()
walk.call(2)
