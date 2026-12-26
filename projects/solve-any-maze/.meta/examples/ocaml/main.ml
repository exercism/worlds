open Maze

let turn_around () =
  turn_left ();
  turn_left ()

let rec solve () =
  if can_turn_left () then turn_left ()
  else if can_move () then () (* Keep going straight. *)
  else if can_turn_right () then turn_right ()
  else turn_around ();
  move ();
  solve ()

let () = solve ()
