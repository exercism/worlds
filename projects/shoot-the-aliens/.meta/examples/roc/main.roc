app [main!] { pf: platform "https://github.com/roc-lang/basic-cli/releases/download/0.28.1/7brgwR8YUqfeGrkdfF1V4GPPN7DnP7ftqub9KcrTEZtr.tar.zst" }

import SpaceInvaders

main! = |_args| {
	for steps in [1, 2, 3, 3] {
		for _ in 0..<steps {
			SpaceInvaders.move_right!()
		}
		SpaceInvaders.shoot!()
	}
	Ok({})
}
