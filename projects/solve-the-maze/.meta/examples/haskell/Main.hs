import Control.Monad (replicateM_)
import Maze

walk :: Int -> IO ()
walk steps = replicateM_ steps move

main :: IO ()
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
