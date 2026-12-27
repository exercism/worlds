module Main

import Maze

turn : IO ()
turn = do
    left <- canTurnLeft
    if left
        then turnLeft
        else do
            ahead <- canMove
            if ahead
                then pure () -- Keep going straight.
                else do
                    right <- canTurnRight
                    if right
                        then turnRight
                        else do
                            turnLeft
                            turnLeft

main : IO ()
main = do
    turn
    move
    main
