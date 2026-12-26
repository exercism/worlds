package main

func moveLeft() {
	execInterop("move_left")
}

func moveRight() {
	execInterop("move_right")
}

func shoot() {
	execInterop("shoot")
}

func isAlienAbove() bool {
	return execInterop("is_alien_above") == "true"
}
