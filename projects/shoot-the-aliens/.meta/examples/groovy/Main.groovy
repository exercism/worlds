import static SpaceInvaders.*

for (steps in [1, 2, 3, 3]) {
    steps.times { moveRight() }
    shoot()
}
