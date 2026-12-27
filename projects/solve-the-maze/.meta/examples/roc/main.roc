app [main!] { pf: platform "https://github.com/roc-lang/basic-cli/releases/download/0.28.1/7brgwR8YUqfeGrkdfF1V4GPPN7DnP7ftqub9KcrTEZtr.tar.zst" }

import Maze

walk! = |steps| {
	for _ in 0..<steps {
		Maze.move!()
	}
}

main! = |_args| {
	walk!(2)
	Maze.turn_left!()
	walk!(2)
	Maze.turn_left!()
	walk!(2)
	Maze.turn_right!()
	walk!(2)
	Maze.turn_right!()
	walk!(6)
	Maze.turn_left!()
	walk!(2)
	Ok({})
}
