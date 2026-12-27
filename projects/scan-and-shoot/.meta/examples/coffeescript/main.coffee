{ isAlienAbove, moveRight, shoot } = require './space_invaders'

loop
  shoot() while isAlienAbove()
  moveRight()
