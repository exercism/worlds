module Main where

import Prelude

import Control.Monad.Rec.Class (forever)
import Effect (Effect)
import SpaceInvaders

shootColumn :: Effect Unit
shootColumn = do
  alien <- isAlienAbove
  when alien do
    shoot
    shootColumn

main :: Effect Unit
main = forever do
  shootColumn
  moveRight
