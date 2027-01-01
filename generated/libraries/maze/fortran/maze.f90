! Each of the world's functions is a procedure of this module.
! One that gives nothing back is a subroutine, such as call move().
! One that answers is a function.
module maze
  use interop, only: exec_interop, interop_text
  implicit none
  private

  public :: move
  public :: turn_left
  public :: turn_right
  public :: can_move
  public :: can_turn_left
  public :: can_turn_right

contains

  ! Moves the character one cell forward.
  subroutine move()
    character(len=:), allocatable :: reply

    reply = exec_interop("move")
  end subroutine

  ! Turns the character 90 degrees to its left.
  subroutine turn_left()
    character(len=:), allocatable :: reply

    reply = exec_interop("turn_left")
  end subroutine

  ! Turns the character 90 degrees to its right.
  subroutine turn_right()
    character(len=:), allocatable :: reply

    reply = exec_interop("turn_right")
  end subroutine

  ! Says whether the cell ahead of the character is free.
  function can_move() result(answer)
    logical :: answer
    character(len=:), allocatable :: reply

    reply = exec_interop("can_move")
    answer = reply == "true"
  end function

  ! Says whether the cell to the character's left is free.
  function can_turn_left() result(answer)
    logical :: answer
    character(len=:), allocatable :: reply

    reply = exec_interop("can_turn_left")
    answer = reply == "true"
  end function

  ! Says whether the cell to the character's right is free.
  function can_turn_right() result(answer)
    logical :: answer
    character(len=:), allocatable :: reply

    reply = exec_interop("can_turn_right")
    answer = reply == "true"
  end function

end module
