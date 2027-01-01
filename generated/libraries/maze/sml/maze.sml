use "interop.sml";

structure Maze = struct
  (* Moves the character one cell forward. *)
  fun move () = ignore (Interop.exec "move" [])

  (* Turns the character 90 degrees to its left. *)
  fun turnLeft () = ignore (Interop.exec "turn_left" [])

  (* Turns the character 90 degrees to its right. *)
  fun turnRight () = ignore (Interop.exec "turn_right" [])

  (* Says whether the cell ahead of the character is free. *)
  fun canMove () = Interop.exec "can_move" [] = "true"

  (* Says whether the cell to the character's left is free. *)
  fun canTurnLeft () = Interop.exec "can_turn_left" [] = "true"

  (* Says whether the cell to the character's right is free. *)
  fun canTurnRight () = Interop.exec "can_turn_right" [] = "true"
end
