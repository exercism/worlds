app [main!] { pf: platform "https://github.com/roc-lang/basic-cli/releases/download/0.28.1/7brgwR8YUqfeGrkdfF1V4GPPN7DnP7ftqub9KcrTEZtr.tar.zst" }

import Maze

main! = |_args| {
	# Write your solution here.
	Maze.move!()
	Maze.move!()
	Maze.turn_left!()
	Ok({})
}
