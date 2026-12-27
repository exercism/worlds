open Maze

fun walk 0 = ()
  | walk steps = (
      move ();
      walk (steps - 1)
    )

val () = (
  walk 2;
  turnLeft ();
  walk 2;
  turnLeft ();
  walk 2;
  turnRight ();
  walk 2;
  turnRight ();
  walk 6;
  turnLeft ();
  walk 2
)
