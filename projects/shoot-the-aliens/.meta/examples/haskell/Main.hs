import Control.Monad (forM_, replicateM_)
import SpaceInvaders

main :: IO ()
main =
  forM_ [1, 2, 3, 3] $ \steps -> do
    replicateM_ steps moveRight
    shoot
