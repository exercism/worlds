import maze

fn walk(steps int) {
	for _ in 0 .. steps {
		maze.move()
	}
}

fn main() {
	walk(2)
	maze.turn_left()
	walk(2)
	maze.turn_left()
	walk(2)
	maze.turn_right()
	walk(2)
	maze.turn_right()
	walk(6)
	maze.turn_left()
	walk(2)
}
