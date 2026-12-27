module Main exposing (main)

import SpaceInvaders exposing (..)


main : Solution ()
main =
    program solution


moveAndShoot : Int -> Action ()
moveAndShoot steps =
    sequence
        [ repeat steps moveRight
        , shoot
        ]


solution : Action ()
solution =
    sequence (List.map moveAndShoot [ 1, 2, 3, 3 ])
