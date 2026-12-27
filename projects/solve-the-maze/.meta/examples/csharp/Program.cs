void Walk(int steps)
{
    for (var i = 0; i < steps; i++)
    {
        Maze.Move();
    }
}

Walk(2);
Maze.TurnLeft();
Walk(2);
Maze.TurnLeft();
Walk(2);
Maze.TurnRight();
Walk(2);
Maze.TurnRight();
Walk(6);
Maze.TurnLeft();
Walk(2);
