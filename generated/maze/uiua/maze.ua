# Import this file to call the world's functions.
# Each function has a twin that ends in "At" and takes the line of the call.
# The build writes the twin in place of each call in your code, so every call carries its line.
Interop ~ "interop.ua"

# Moves the character one cell forward.
MoveAt ← ◌Interop~Exec "move" ⊙[]
Move ← (MoveAt 0)

# Turns the character 90 degrees to its left.
TurnLeftAt ← ◌Interop~Exec "turn_left" ⊙[]
TurnLeft ← (TurnLeftAt 0)

# Turns the character 90 degrees to its right.
TurnRightAt ← ◌Interop~Exec "turn_right" ⊙[]
TurnRight ← (TurnRightAt 0)

# Says whether the cell ahead of the character is free.
CanMoveAt ← ≍"true" Interop~Exec "can_move" ⊙[]
CanMove ← (CanMoveAt 0)

# Says whether the cell to the character's left is free.
CanTurnLeftAt ← ≍"true" Interop~Exec "can_turn_left" ⊙[]
CanTurnLeft ← (CanTurnLeftAt 0)

# Says whether the cell to the character's right is free.
CanTurnRightAt ← ≍"true" Interop~Exec "can_turn_right" ⊙[]
CanTurnRight ← (CanTurnRightAt 0)
