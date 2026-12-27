extends "maze.gd"


func walk(steps: int):
	for _step in steps:
		move()


func run():
	walk(2)
	turn_left()
	walk(2)
	turn_left()
	walk(2)
	turn_right()
	walk(2)
	turn_right()
	walk(6)
	turn_left()
	walk(2)
