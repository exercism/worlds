program main
  use space_invaders
  implicit none

  integer, parameter :: steps(4) = [1, 2, 3, 3]
  integer :: i, j

  do i = 1, size(steps)
    do j = 1, steps(i)
      call move_right()
    end do
    call shoot()
  end do
end program
