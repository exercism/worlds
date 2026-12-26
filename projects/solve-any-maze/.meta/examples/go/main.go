package main

func main() {
	for {
		switch {
		case canTurnLeft():
			turnLeft()
		case canMove():
			// Keep going straight.
		case canTurnRight():
			turnRight()
		default:
			turnLeft()
			turnLeft()
		}

		move()
	}
}
