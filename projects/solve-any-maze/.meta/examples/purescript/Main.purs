module Main where

import Prelude

import Control.Monad.Rec.Class (forever)
import Effect (Effect)
import Maze

turn :: Effect Unit
turn = do
  left <- canTurnLeft
  if left then turnLeft
  else do
    ahead <- canMove
    if ahead then pure unit -- Keep going straight.
    else do
      right <- canTurnRight
      if right then turnRight
      else do
        turnLeft
        turnLeft

main :: Effect Unit
main = forever do
  turn
  move
