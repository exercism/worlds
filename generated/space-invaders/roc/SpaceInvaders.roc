import Interop

# Each function has a twin that ends in `_at!` and takes the line of the call.
# The build writes the twin in place of each call in main.roc, so every call carries its line.
SpaceInvaders :: [].{

	## Moves the laser cannon one position to the left.
	move_left! : () => {}
	move_left! = || move_left_at!(0)

	move_left_at! : U64 => {}
	move_left_at! = |line| {
		_ = Interop.exec!("move_left", line, [])
		{}
	}

	## Moves the laser cannon one position to the right.
	move_right! : () => {}
	move_right! = || move_right_at!(0)

	move_right_at! : U64 => {}
	move_right_at! = |line| {
		_ = Interop.exec!("move_right", line, [])
		{}
	}

	## Fires the laser upwards.
	shoot! : () => {}
	shoot! = || shoot_at!(0)

	shoot_at! : U64 => {}
	shoot_at! = |line| {
		_ = Interop.exec!("shoot", line, [])
		{}
	}

	## Says whether an alien is above the laser cannon.
	is_alien_above! : () => Bool
	is_alien_above! = || is_alien_above_at!(0)

	is_alien_above_at! : U64 => Bool
	is_alien_above_at! = |line| Interop.exec!("is_alien_above", line, []) == "true"
}
