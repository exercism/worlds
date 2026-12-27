source maze.vim

function! Walk(steps) abort
  for l:step in range(a:steps)
    call Move()
  endfor
endfunction

call Walk(2)
call TurnLeft()
call Walk(2)
call TurnLeft()
call Walk(2)
call TurnRight()
call Walk(2)
call TurnRight()
call Walk(6)
call TurnLeft()
call Walk(2)
