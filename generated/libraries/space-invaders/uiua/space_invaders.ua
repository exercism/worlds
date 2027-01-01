# Import this file to call the world's functions.
# Each function has a twin that ends in "At" and takes the line of the call.
# The build writes the twin in place of each call in your code, so every call carries its line.
Interop ~ "interop.ua"

# Moves the laser cannon one position to the left.
MoveLeftAt ← ◌Interop~Exec "move_left" ⊙[]
MoveLeft ← (MoveLeftAt 0)

# Moves the laser cannon one position to the right.
MoveRightAt ← ◌Interop~Exec "move_right" ⊙[]
MoveRight ← (MoveRightAt 0)

# Fires the laser upwards.
ShootAt ← ◌Interop~Exec "shoot" ⊙[]
Shoot ← (ShootAt 0)

# Says whether an alien is above the laser cannon.
IsAlienAboveAt ← ≍"true" Interop~Exec "is_alien_above" ⊙[]
IsAlienAbove ← (IsAlienAboveAt 0)
