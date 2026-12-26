# Shoot the aliens

Your program controls the laser cannon at the bottom of the screen.
Look at where the aliens are, then write the moves and shots that destroy them all.
The first move is already there.

You have two functions:

- `move_right` moves the laser cannon one position to the right.
- `shoot` fires the laser upwards.

The run stops with an error in three cases:

- You shoot when no alien is above the cannon, because wasting ammo is not allowed.
- You shoot twice without moving, because the cannon overheats.
- You move off the right edge of the screen.

The run ends as soon as the last alien is shot.

The library tab shows how each function is spelled in your language.
