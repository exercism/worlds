package main

import "solution/maze"

func main() {
	for {
		switch {
		case maze.CanTurnLeft():
			maze.TurnLeft()
		case maze.CanMove():
			// Keep going straight.
		case maze.CanTurnRight():
			maze.TurnRight()
		default:
			maze.TurnLeft()
			maze.TurnLeft()
		}

		maze.Move()
	}
}
