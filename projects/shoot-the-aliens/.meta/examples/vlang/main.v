import space_invaders

fn main() {
	for steps in [1, 2, 3, 3] {
		for _ in 0 .. steps {
			space_invaders.move_right()
		}
		space_invaders.shoot()
	}
}
