package main

import "maze"

main :: proc() {
	for {
		if maze.can_turn_left() {
			maze.turn_left()
		} else if maze.can_move() {
			// Keep going straight.
		} else if maze.can_turn_right() {
			maze.turn_right()
		} else {
			maze.turn_left()
			maze.turn_left()
		}

		maze.move()
	}
}
