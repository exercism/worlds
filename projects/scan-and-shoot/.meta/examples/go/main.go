package main

import "solution/spaceinvaders"

func main() {
	for {
		for spaceinvaders.IsAlienAbove() {
			spaceinvaders.Shoot()
		}
		spaceinvaders.MoveRight()
	}
}
