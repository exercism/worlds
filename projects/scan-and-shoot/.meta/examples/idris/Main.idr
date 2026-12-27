module Main

import SpaceInvaders

shootColumn : IO ()
shootColumn = do
    alien <- isAlienAbove
    when alien $ do
        shoot
        shootColumn

main : IO ()
main = do
    shootColumn
    moveRight
    main
