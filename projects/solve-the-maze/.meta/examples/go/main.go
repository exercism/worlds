package main

import "solution/maze"

func walk(steps int) {
	for i := 0; i < steps; i++ {
		maze.Move()
	}
}

func main() {
	walk(2)
	maze.TurnLeft()
	walk(2)
	maze.TurnLeft()
	walk(2)
	maze.TurnRight()
	walk(2)
	maze.TurnRight()
	walk(6)
	maze.TurnLeft()
	walk(2)
}
