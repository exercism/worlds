using static SpaceInvaders;

foreach (var steps in new[] { 1, 2, 3, 3 })
{
    for (var i = 0; i < steps; i++)
    {
        MoveRight();
    }
    Shoot();
}
