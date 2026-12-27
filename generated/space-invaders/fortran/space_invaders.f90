! Each of the world's functions is a procedure of this module.
! One that gives nothing back is a subroutine, such as call move_left().
! One that answers is a function.
module space_invaders
  use interop, only: exec_interop, interop_text
  implicit none
  private

  public :: move_left
  public :: move_right
  public :: shoot
  public :: is_alien_above

contains

  ! Moves the laser cannon one position to the left.
  subroutine move_left()
    character(len=:), allocatable :: reply

    reply = exec_interop("move_left")
  end subroutine

  ! Moves the laser cannon one position to the right.
  subroutine move_right()
    character(len=:), allocatable :: reply

    reply = exec_interop("move_right")
  end subroutine

  ! Fires the laser upwards.
  subroutine shoot()
    character(len=:), allocatable :: reply

    reply = exec_interop("shoot")
  end subroutine

  ! Says whether an alien is above the laser cannon.
  function is_alien_above() result(answer)
    logical :: answer
    character(len=:), allocatable :: reply

    reply = exec_interop("is_alien_above")
    answer = reply == "true"
  end function

end module
