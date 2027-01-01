// Package maze holds the functions a program calls, such as maze.Move().
package maze

func Move() {
	execInterop("move")
}

func TurnLeft() {
	execInterop("turn_left")
}

func TurnRight() {
	execInterop("turn_right")
}

func CanMove() bool {
	return execInterop("can_move") == "true"
}

func CanTurnLeft() bool {
	return execInterop("can_turn_left") == "true"
}

func CanTurnRight() bool {
	return execInterop("can_turn_right") == "true"
}
