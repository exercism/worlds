program main
  use space_invaders
  implicit none

  do
    do while (is_alien_above())
      call shoot()
    end do
    call move_right()
  end do
end program
