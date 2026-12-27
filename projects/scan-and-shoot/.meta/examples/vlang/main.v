import space_invaders

fn main() {
	for {
		for space_invaders.is_alien_above() {
			space_invaders.shoot()
		}
		space_invaders.move_right()
	}
}
