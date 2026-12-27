@include "space_invaders"

BEGIN {
  split("1 2 3 3", columns)
  for (i = 1; i <= 4; i++) {
    for (step = 0; step < columns[i]; step++)
      move_right()
    shoot()
  }
}
