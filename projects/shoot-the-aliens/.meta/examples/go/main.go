package main

import "solution/spaceinvaders"

func main() {
	for _, steps := range []int{1, 2, 3, 3} {
		for i := 0; i < steps; i++ {
			spaceinvaders.MoveRight()
		}
		spaceinvaders.Shoot()
	}
}
