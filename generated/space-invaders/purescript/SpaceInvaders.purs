module SpaceInvaders where

import Prelude

import Effect (Effect)
import Interop as Interop

moveLeft :: Effect Unit
moveLeft = unit <$ Interop.exec "move_left" []

moveRight :: Effect Unit
moveRight = unit <$ Interop.exec "move_right" []

shoot :: Effect Unit
shoot = unit <$ Interop.exec "shoot" []

isAlienAbove :: Effect Boolean
isAlienAbove = (_ == "true") <$> Interop.exec "is_alien_above" []
