open Maze

let walk steps =
  for _ = 1 to steps do
    move ()
  done

let () =
  walk 2;
  turn_left ();
  walk 2;
  turn_left ();
  walk 2;
  turn_right ();
  walk 2;
  turn_right ();
  walk 6;
  turn_left ();
  walk 2
