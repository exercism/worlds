import interop

# Each function is a template, so that instantiationInfo() gives the line of the code that calls it.

template move*() =
  ## Moves the character one cell forward.
  discard execInterop("move", instantiationInfo().line)

template turnLeft*() =
  ## Turns the character 90 degrees to its left.
  discard execInterop("turn_left", instantiationInfo().line)

template turnRight*() =
  ## Turns the character 90 degrees to its right.
  discard execInterop("turn_right", instantiationInfo().line)

template canMove*(): bool =
  ## Says whether the cell ahead of the character is free.
  execInterop("can_move", instantiationInfo().line) == "true"

template canTurnLeft*(): bool =
  ## Says whether the cell to the character's left is free.
  execInterop("can_turn_left", instantiationInfo().line) == "true"

template canTurnRight*(): bool =
  ## Says whether the cell to the character's right is free.
  execInterop("can_turn_right", instantiationInfo().line) == "true"
