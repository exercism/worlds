[<RequireQualifiedAccess>]
module Maze

let move () = Interop.exec "move" [] |> ignore

let turnLeft () = Interop.exec "turn_left" [] |> ignore

let turnRight () = Interop.exec "turn_right" [] |> ignore

let canMove () = Interop.exec "can_move" [] = "true"

let canTurnLeft () = Interop.exec "can_turn_left" [] = "true"

let canTurnRight () = Interop.exec "can_turn_right" [] = "true"
