use interop.nu

export-env {
  interop exec program_started 0
}

# Nushell gives a missing optional argument the place of the call.
# So each function takes an `at` that a program leaves out, and reads the call's place from it.

# Moves the laser cannon one position to the left.
export def move-left [at?: nothing]: nothing -> nothing {
  interop exec move_left (metadata $at).span.start | ignore
}

# Moves the laser cannon one position to the right.
export def move-right [at?: nothing]: nothing -> nothing {
  interop exec move_right (metadata $at).span.start | ignore
}

# Fires the laser upwards.
export def shoot [at?: nothing]: nothing -> nothing {
  interop exec shoot (metadata $at).span.start | ignore
}

# Says whether an alien is above the laser cannon.
export def is-alien-above [at?: nothing]: nothing -> bool {
  (interop exec is_alien_above (metadata $at).span.start) == "true"
}
