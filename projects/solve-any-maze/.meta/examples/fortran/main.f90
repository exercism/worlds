program main
  use maze
  implicit none

  do
    if (can_turn_left()) then
      call turn_left()
    else if (can_move()) then
      ! Keep going straight.
    else if (can_turn_right()) then
      call turn_right()
    else
      call turn_left()
      call turn_left()
    end if

    call move()
  end do
end program
