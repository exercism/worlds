import Control.Monad (forever)
import Maze

turn :: IO ()
turn = do
  left <- canTurnLeft
  if left
    then turnLeft
    else do
      ahead <- canMove
      if ahead
        then return () -- Keep going straight.
        else do
          right <- canTurnRight
          if right
            then turnRight
            else turnLeft >> turnLeft

main :: IO ()
main = forever $ do
  turn
  move
