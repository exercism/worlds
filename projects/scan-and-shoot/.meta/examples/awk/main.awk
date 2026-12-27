@include "space_invaders"

BEGIN {
  while (1) {
    while (is_alien_above())
      shoot()
    move_right()
  }
}
