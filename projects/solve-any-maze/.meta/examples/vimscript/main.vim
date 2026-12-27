source maze.vim

while v:true
  if CanTurnLeft()
    call TurnLeft()
  elseif CanMove()
    " Keep going straight.
  elseif CanTurnRight()
    call TurnRight()
  else
    call TurnLeft()
    call TurnLeft()
  endif

  call Move()
endwhile
