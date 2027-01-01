module SpaceInvaders exposing (..)

{-| Import this module to call the world's functions.

Each function is an `Action`: a value that describes one call to the world.
`program` runs the action it is given, and `andThen`, `sequence`, `repeat` and `forever` join actions together.

Each function has a twin that ends in `At` and takes the line of the call.
The build writes the twin in place of each function your code names, so every call carries its line.

-}

import Interop


type alias Action a =
    Interop.Action a


type alias Solution a =
    Interop.Solution a


{-| Runs an action. A solution's `main` is `program` and the action to run.
-}
program : Action a -> Solution a
program =
    Interop.program


{-| An action that calls nothing and gives a value.
-}
succeed : a -> Action a
succeed =
    Interop.succeed


{-| Runs an action, then the action the function makes from its value.
-}
andThen : (a -> Action b) -> Action a -> Action b
andThen =
    Interop.andThen


map : (a -> b) -> Action a -> Action b
map =
    Interop.map


{-| Runs each action in the list, in order.
-}
sequence : List (Action ()) -> Action ()
sequence =
    Interop.sequence


repeat : Int -> Action a -> Action ()
repeat =
    Interop.repeat


{-| Runs an action again and again, until the world stops the program.
-}
forever : Action a -> Action b
forever =
    Interop.forever


{-| Moves the laser cannon one position to the left.
-}
moveLeft : Action ()
moveLeft =
    moveLeftAt 0


moveLeftAt : Int -> Action ()
moveLeftAt line =
    Interop.exec "move_left" line []
        |> Interop.map (always ())


{-| Moves the laser cannon one position to the right.
-}
moveRight : Action ()
moveRight =
    moveRightAt 0


moveRightAt : Int -> Action ()
moveRightAt line =
    Interop.exec "move_right" line []
        |> Interop.map (always ())


{-| Fires the laser upwards.
-}
shoot : Action ()
shoot =
    shootAt 0


shootAt : Int -> Action ()
shootAt line =
    Interop.exec "shoot" line []
        |> Interop.map (always ())


{-| Says whether an alien is above the laser cannon.
-}
isAlienAbove : Action Bool
isAlienAbove =
    isAlienAboveAt 0


isAlienAboveAt : Int -> Action Bool
isAlienAboveAt line =
    Interop.exec "is_alien_above" line []
        |> Interop.map ((==) "true")
