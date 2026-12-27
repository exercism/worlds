import space_invaders;

void main()
{
    int[] steps = [1, 2, 3, 3];

    foreach (count; steps)
    {
        foreach (i; 0 .. count)
        {
            moveRight();
        }
        shoot();
    }
}
