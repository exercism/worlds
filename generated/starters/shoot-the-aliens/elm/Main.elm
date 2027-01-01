module Main exposing (main)

import SpaceInvaders exposing (..)


main : Solution ()
main =
    program solution


solution : Action ()
solution =
    -- Write your solution here.
    sequence
        [ moveRight
        ]
