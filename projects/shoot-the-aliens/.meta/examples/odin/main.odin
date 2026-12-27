package main

import "space_invaders"

main :: proc() {
	for steps in ([]int{1, 2, 3, 3}) {
		for _ in 0 ..< steps {
			space_invaders.move_right()
		}
		space_invaders.shoot()
	}
}
