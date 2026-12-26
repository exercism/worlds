package main

func move() {
	execInterop("move")
}

func turnLeft() {
	execInterop("turn_left")
}

func turnRight() {
	execInterop("turn_right")
}

func canMove() bool {
	return execInterop("can_move") == "true"
}

func canTurnLeft() bool {
	return execInterop("can_turn_left") == "true"
}

func canTurnRight() bool {
	return execInterop("can_turn_right") == "true"
}
