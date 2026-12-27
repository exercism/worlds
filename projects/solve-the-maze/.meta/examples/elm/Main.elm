module Main exposing (main)

import Maze exposing (..)


main : Solution ()
main =
    program solution


walk : Int -> Action ()
walk steps =
    repeat steps move


solution : Action ()
solution =
    sequence
        [ walk 2
        , turnLeft
        , walk 2
        , turnLeft
        , walk 2
        , turnRight
        , walk 2
        , turnRight
        , walk 6
        , turnLeft
        , walk 2
        ]
