{ moveRight, shoot } = require './space_invaders'

for steps in [1, 2, 3, 3]
  moveRight() for i in [1..steps]
  shoot()
