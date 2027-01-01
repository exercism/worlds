import interop

# Each function is a template, so that instantiationInfo() gives the line of the code that calls it.

template moveLeft*() =
  ## Moves the laser cannon one position to the left.
  discard execInterop("move_left", instantiationInfo().line)

template moveRight*() =
  ## Moves the laser cannon one position to the right.
  discard execInterop("move_right", instantiationInfo().line)

template shoot*() =
  ## Fires the laser upwards.
  discard execInterop("shoot", instantiationInfo().line)

template isAlienAbove*(): bool =
  ## Says whether an alien is above the laser cannon.
  execInterop("is_alien_above", instantiationInfo().line) == "true"
