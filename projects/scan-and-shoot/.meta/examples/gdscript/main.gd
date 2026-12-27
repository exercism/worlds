extends "space_invaders.gd"


func run():
	while true:
		while is_alien_above():
			shoot()
		move_right()
