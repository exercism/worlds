open Maze

fun turnAround () = (
  turnLeft ();
  turnLeft ()
)

fun solve () = (
  if canTurnLeft () then turnLeft ()
  else if canMove () then () (* Keep going straight. *)
  else if canTurnRight () then turnRight ()
  else turnAround ();
  move ();
  solve ()
)

val () = solve ()
