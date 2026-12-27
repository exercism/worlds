use "interop.sml";

structure SpaceInvaders = struct
  (* Moves the laser cannon one position to the left. *)
  fun moveLeft () = ignore (Interop.exec "move_left" [])

  (* Moves the laser cannon one position to the right. *)
  fun moveRight () = ignore (Interop.exec "move_right" [])

  (* Fires the laser upwards. *)
  fun shoot () = ignore (Interop.exec "shoot" [])

  (* Says whether an alien is above the laser cannon. *)
  fun isAlienAbove () = Interop.exec "is_alien_above" [] = "true"
end
