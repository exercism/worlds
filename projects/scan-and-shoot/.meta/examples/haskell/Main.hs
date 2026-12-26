import Control.Monad (forever, when)
import SpaceInvaders

shootColumn :: IO ()
shootColumn = do
  alien <- isAlienAbove
  when alien $ do
    shoot
    shootColumn

main :: IO ()
main = forever $ do
  shootColumn
  moveRight
