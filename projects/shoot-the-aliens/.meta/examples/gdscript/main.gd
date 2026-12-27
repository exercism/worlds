extends "space_invaders.gd"


func run():
	for steps in [1, 2, 3, 3]:
		for _step in steps:
			move_right()
		shoot()
