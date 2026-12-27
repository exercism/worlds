package main

import "maze"

walk :: proc(steps: int) {
	for _ in 0 ..< steps {
		maze.move()
	}
}

main :: proc() {
	walk(2)
	maze.turn_left()
	walk(2)
	maze.turn_left()
	walk(2)
	maze.turn_right()
	walk(2)
	maze.turn_right()
	walk(6)
	maze.turn_left()
	walk(2)
}
