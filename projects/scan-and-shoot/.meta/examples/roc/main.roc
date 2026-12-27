app [main!] { pf: platform "https://github.com/roc-lang/basic-cli/releases/download/0.28.1/7brgwR8YUqfeGrkdfF1V4GPPN7DnP7ftqub9KcrTEZtr.tar.zst" }

import SpaceInvaders

# The run ends when the last alien is shot, so this never has to return.
main! = |args| {
	while SpaceInvaders.is_alien_above!() {
		SpaceInvaders.shoot!()
	}
	SpaceInvaders.move_right!()
	main!(args)
}
