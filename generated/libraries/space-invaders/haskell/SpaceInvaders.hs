module SpaceInvaders where

import GHC.Stack (HasCallStack)
import qualified Interop

-- HasCallStack gives each call the line of the code that makes it.

moveLeft :: HasCallStack => IO ()
moveLeft = () <$ Interop.exec "move_left" []

moveRight :: HasCallStack => IO ()
moveRight = () <$ Interop.exec "move_right" []

shoot :: HasCallStack => IO ()
shoot = () <$ Interop.exec "shoot" []

isAlienAbove :: HasCallStack => IO Bool
isAlienAbove = (== "true") <$> Interop.exec "is_alien_above" []
