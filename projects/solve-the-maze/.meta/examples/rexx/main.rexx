call walk 2
call turn_left
call walk 2
call turn_left
call walk 2
call turn_right
call walk 2
call turn_right
call walk 6
call turn_left
call walk 2
exit

walk: procedure
  parse arg steps
  do steps
    call move
  end
  return
