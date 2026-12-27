module Main exposing (main)

import SpaceInvaders exposing (..)


main : Solution ()
main =
    program solution


shootColumn : Action ()
shootColumn =
    isAlienAbove
        |> andThen
            (\alien ->
                if alien then
                    shoot |> andThen (\_ -> shootColumn)

                else
                    succeed ()
            )


solution : Action ()
solution =
    forever (sequence [ shootColumn, moveRight ])
