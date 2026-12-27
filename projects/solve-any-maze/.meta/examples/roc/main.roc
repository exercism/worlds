app [main!] { pf: platform "https://github.com/roc-lang/basic-cli/releases/download/0.28.1/7brgwR8YUqfeGrkdfF1V4GPPN7DnP7ftqub9KcrTEZtr.tar.zst" }

import Maze

turn! = || {
	if Maze.can_turn_left!() {
		Maze.turn_left!()
	} else if Maze.can_move!() {
		# Keep going straight.
		{}
	} else if Maze.can_turn_right!() {
		Maze.turn_right!()
	} else {
		Maze.turn_left!()
		Maze.turn_left!()
	}
}

# The run ends when the character reaches the goal, so this never has to return.
main! = |args| {
	turn!()
	Maze.move!()
	main!(args)
}
