program main
  use maze
  implicit none

  call walk(2)
  call turn_left()
  call walk(2)
  call turn_left()
  call walk(2)
  call turn_right()
  call walk(2)
  call turn_right()
  call walk(6)
  call turn_left()
  call walk(2)

contains

  subroutine walk(steps)
    integer, intent(in) :: steps
    integer :: i

    do i = 1, steps
      call move()
    end do
  end subroutine

end program
