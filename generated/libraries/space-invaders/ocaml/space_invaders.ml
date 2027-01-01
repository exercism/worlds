(** Moves the laser cannon one position to the left. *)
let move_left () = ignore (Interop.exec "move_left" [])

(** Moves the laser cannon one position to the right. *)
let move_right () = ignore (Interop.exec "move_right" [])

(** Fires the laser upwards. *)
let shoot () = ignore (Interop.exec "shoot" [])

(** Says whether an alien is above the laser cannon. *)
let is_alien_above () = Interop.exec "is_alien_above" [] = "true"
