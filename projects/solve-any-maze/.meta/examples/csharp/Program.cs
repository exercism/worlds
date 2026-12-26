using static Maze;

while (true)
{
    if (CanTurnLeft())
    {
        TurnLeft();
    }
    else if (CanMove())
    {
        // Keep going straight.
    }
    else if (CanTurnRight())
    {
        TurnRight();
    }
    else
    {
        TurnLeft();
        TurnLeft();
    }

    Move();
}
