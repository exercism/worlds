let walk steps =
    for _ in 1..steps do
        Maze.move ()

walk 2
Maze.turnLeft ()
walk 2
Maze.turnLeft ()
walk 2
Maze.turnRight ()
walk 2
Maze.turnRight ()
walk 6
Maze.turnLeft ()
walk 2
