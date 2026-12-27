while (true)
{
    if (Maze.CanTurnLeft())
    {
        Maze.TurnLeft();
    }
    else if (Maze.CanMove())
    {
        // Keep going straight.
    }
    else if (Maze.CanTurnRight())
    {
        Maze.TurnRight();
    }
    else
    {
        Maze.TurnLeft();
        Maze.TurnLeft();
    }

    Maze.Move();
}
