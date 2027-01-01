source ./interop.sh

move_left() {
  exec_interop move_left "${BASH_LINENO[0]}" "$@"
}

move_right() {
  exec_interop move_right "${BASH_LINENO[0]}" "$@"
}

shoot() {
  exec_interop shoot "${BASH_LINENO[0]}" "$@"
}

is_alien_above() {
  exec_interop is_alien_above "${BASH_LINENO[0]}" "$@"
  [ "$INTEROP_REPLY" = true ]
}
