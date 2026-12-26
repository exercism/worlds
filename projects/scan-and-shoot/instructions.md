# Scan and shoot

Write one program that shoots down every alien in each fleet.
The same program runs against several fleets, so it can't rely on knowing where the aliens are.

You have four functions:

- `move_left` moves the laser cannon one position to the left.
- `move_right` moves the laser cannon one position to the right.
- `shoot` fires the laser upwards and destroys the lowest alien in that column.
- `is_alien_above` says whether an alien is above the laser cannon.

The run stops with an error if you shoot when no alien is above the cannon, or if you move off either edge of the screen.
The run ends as soon as the last alien is shot, so your program can loop forever.

The library tab shows how each function is spelled in your language.

## Bonus task

In the last fleet, some columns hold more than one alien.
Shoot them all down too.
