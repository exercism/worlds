[<RequireQualifiedAccess>]
module SpaceInvaders

let moveLeft () = Interop.exec "move_left" [] |> ignore

let moveRight () = Interop.exec "move_right" [] |> ignore

let shoot () = Interop.exec "shoot" [] |> ignore

let isAlienAbove () = Interop.exec "is_alien_above" [] = "true"
