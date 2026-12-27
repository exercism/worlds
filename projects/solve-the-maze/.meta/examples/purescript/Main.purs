module Main where

import Prelude

import Effect (Effect)
import Maze

walk :: Int -> Effect Unit
walk steps = when (steps > 0) do
  move
  walk (steps - 1)

main :: Effect Unit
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
