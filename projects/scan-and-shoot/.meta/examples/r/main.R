source("space_invaders.R")

repeat {
  while (is_alien_above()) {
    shoot()
  }
  move_right()
}
