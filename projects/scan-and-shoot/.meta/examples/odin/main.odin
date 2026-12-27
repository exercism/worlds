package main

import "space_invaders"

main :: proc() {
	for {
		for space_invaders.is_alien_above() {
			space_invaders.shoot()
		}
		space_invaders.move_right()
	}
}
