from space_invaders import *

for steps in [1, 2, 3, 3]:
    for _ in range(steps):
        move_right()
    shoot()
