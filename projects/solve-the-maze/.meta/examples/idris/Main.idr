module Main

import Data.List
import Maze

walk : Nat -> IO ()
walk steps = for_ (replicate steps ()) (\_ => move)

main : IO ()
main = do
    walk 2
    turnLeft
    walk 2
    turnLeft
    walk 2
    turnRight
    walk 2
    turnRight
    walk 6
    turnLeft
    walk 2
