module SpaceInvaders

import public Interop

%language ElabReflection

-- Each function is a macro, which gives its call the line of the code that names it.
-- A macro becomes a call to the function next to it, which takes that line first.

export
moveLeftAt : Int -> IO ()
moveLeftAt line = ignore $ Interop.exec "move_left" line []

public export %macro
moveLeft : Elab a
moveLeft = atLine `{SpaceInvaders.moveLeftAt}

export
moveRightAt : Int -> IO ()
moveRightAt line = ignore $ Interop.exec "move_right" line []

public export %macro
moveRight : Elab a
moveRight = atLine `{SpaceInvaders.moveRightAt}

export
shootAt : Int -> IO ()
shootAt line = ignore $ Interop.exec "shoot" line []

public export %macro
shoot : Elab a
shoot = atLine `{SpaceInvaders.shootAt}

export
isAlienAboveAt : Int -> IO Bool
isAlienAboveAt line = (== "true") <$> Interop.exec "is_alien_above" line []

public export %macro
isAlienAbove : Elab a
isAlienAbove = atLine `{SpaceInvaders.isAlienAboveAt}
