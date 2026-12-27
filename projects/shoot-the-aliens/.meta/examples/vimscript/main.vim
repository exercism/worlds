source space_invaders.vim

for steps in [1, 2, 3, 3]
  for step in range(steps)
    call MoveRight()
  endfor
  call Shoot()
endfor
