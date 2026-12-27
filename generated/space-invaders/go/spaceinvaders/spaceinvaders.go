// Package spaceinvaders holds the functions a program calls, such as spaceinvaders.MoveLeft().
package spaceinvaders

func MoveLeft() {
	execInterop("move_left")
}

func MoveRight() {
	execInterop("move_right")
}

func Shoot() {
	execInterop("shoot")
}

func IsAlienAbove() bool {
	return execInterop("is_alien_above") == "true"
}
