module Main exposing (main)

import Maze exposing (..)


main : Solution ()
main =
    program solution


solution : Action ()
solution =
    -- Write your solution here.
    sequence
        [ move
        , move
        , turnLeft
        ]
