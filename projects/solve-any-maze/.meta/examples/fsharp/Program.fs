while true do
    if Maze.canTurnLeft () then
        Maze.turnLeft ()
    elif Maze.canMove () then
        () // Keep going straight.
    elif Maze.canTurnRight () then
        Maze.turnRight ()
    else
        Maze.turnLeft ()
        Maze.turnLeft ()

    Maze.move ()
