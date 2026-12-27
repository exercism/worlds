source space_invaders.vim

while v:true
  while IsAlienAbove()
    call Shoot()
  endwhile
  call MoveRight()
endwhile
