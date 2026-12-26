using static Maze;

void Walk(int steps)
{
    for (var i = 0; i < steps; i++)
    {
        Move();
    }
}

Walk(2);
TurnLeft();
Walk(2);
TurnLeft();
Walk(2);
TurnRight();
Walk(2);
TurnRight();
Walk(6);
TurnLeft();
Walk(2);
