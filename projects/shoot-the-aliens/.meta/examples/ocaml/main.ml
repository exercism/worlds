open Space_invaders

let shoot_after steps =
  for _ = 1 to steps do
    move_right ()
  done;
  shoot ()

let () = List.iter shoot_after [ 1; 2; 3; 3 ]
