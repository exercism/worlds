source("space_invaders.R")

for (steps in c(1, 2, 3, 3)) {
  for (step in seq_len(steps)) {
    move_right()
  }
  shoot()
}
