module Main

import Data.List
import SpaceInvaders

main : IO ()
main =
    for_ [1, 2, 3, 3] $ \steps => do
        for_ (replicate steps ()) (\_ => moveRight)
        shoot
