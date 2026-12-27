use space-invaders.nu *

for steps in [1 2 3 3] {
  for _ in 1..$steps {
    move-right
  }
  shoot
}
