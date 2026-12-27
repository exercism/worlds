import maze;

void main()
{
    while (true)
    {
        if (canTurnLeft())
        {
            turnLeft();
        }
        else if (canMove())
        {
            // Keep going straight.
        }
        else if (canTurnRight())
        {
            turnRight();
        }
        else
        {
            turnLeft();
            turnLeft();
        }

        move();
    }
}
