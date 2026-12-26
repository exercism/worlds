from space_invaders import *

while True:
    while is_alien_above():
        shoot()
    move_right()
