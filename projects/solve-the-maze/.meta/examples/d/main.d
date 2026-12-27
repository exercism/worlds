import maze;

void walk(int steps)
{
    foreach (i; 0 .. steps)
    {
        move();
    }
}

void main()
{
    walk(2);
    turnLeft();
    walk(2);
    turnLeft();
    walk(2);
    turnRight();
    walk(2);
    turnRight();
    walk(6);
    turnLeft();
    walk(2);
}
