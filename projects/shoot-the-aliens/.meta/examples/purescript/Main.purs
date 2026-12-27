module Main where

import Prelude

import Data.Array ((..))
import Data.Foldable (for_)
import Effect (Effect)
import SpaceInvaders

main :: Effect Unit
main =
  for_ [ 1, 2, 3, 3 ] \steps -> do
    for_ (1 .. steps) \_ -> moveRight
    shoot
