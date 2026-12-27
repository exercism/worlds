while (true)
{
    while (SpaceInvaders.IsAlienAbove())
    {
        SpaceInvaders.Shoot();
    }
    SpaceInvaders.MoveRight();
}
