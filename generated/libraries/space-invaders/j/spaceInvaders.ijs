NB. The verbs of the world. A program reaches them by name once it has run: coinsert 'spaceInvaders'
cocurrent 'spaceInvaders'

NB. Moves the laser cannon one position to the left.
move_left =: 3 : 0
  'move_left' exec_interop_ ''
  i. 0 0
)

NB. Moves the laser cannon one position to the right.
move_right =: 3 : 0
  'move_right' exec_interop_ ''
  i. 0 0
)

NB. Fires the laser upwards.
shoot =: 3 : 0
  'shoot' exec_interop_ ''
  i. 0 0
)

NB. Says whether an alien is above the laser cannon.
is_alien_above =: 3 : 0
  'true' -: 'is_alien_above' exec_interop_ ''
)

cocurrent 'base'
