import space_invaders;

void main()
{
    while (true)
    {
        while (isAlienAbove())
        {
            shoot();
        }
        moveRight();
    }
}
