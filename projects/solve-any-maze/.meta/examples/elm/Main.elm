module Main exposing (main)

import Maze exposing (..)


main : Solution ()
main =
    program solution


{-| Runs one action when the answer is yes, and the other when it is no.
-}
choose : Action Bool -> Action a -> Action a -> Action a
choose question yes no =
    question
        |> andThen
            (\answer ->
                if answer then
                    yes

                else
                    no
            )


turn : Action ()
turn =
    choose canTurnLeft turnLeft <|
        -- With the way ahead clear, keep going straight.
        choose canMove (succeed ()) <|
            choose canTurnRight turnRight <|
                sequence [ turnLeft, turnLeft ]


solution : Action ()
solution =
    forever (sequence [ turn, move ])
