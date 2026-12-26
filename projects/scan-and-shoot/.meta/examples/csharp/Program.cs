using static SpaceInvaders;

while (true)
{
    while (IsAlienAbove())
    {
        Shoot();
    }
    MoveRight();
}
