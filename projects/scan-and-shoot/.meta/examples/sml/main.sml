open SpaceInvaders

val () =
  while true do (
    while isAlienAbove () do
      shoot ();
    moveRight ()
  )
