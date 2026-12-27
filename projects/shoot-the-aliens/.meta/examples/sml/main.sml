open SpaceInvaders

fun shootAfter 0 = shoot ()
  | shootAfter steps = (
      moveRight ();
      shootAfter (steps - 1)
    )

val () = List.app shootAfter [1, 2, 3, 3]
