module Maze exposing (..)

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


{-| Moves the character one cell forward.
-}
move : Action ()
move =
    moveAt 0


moveAt : Int -> Action ()
moveAt line =
    Interop.exec "move" line []
        |> Interop.map (always ())


{-| Turns the character 90 degrees to its left.
-}
turnLeft : Action ()
turnLeft =
    turnLeftAt 0


turnLeftAt : Int -> Action ()
turnLeftAt line =
    Interop.exec "turn_left" line []
        |> Interop.map (always ())


{-| Turns the character 90 degrees to its right.
-}
turnRight : Action ()
turnRight =
    turnRightAt 0


turnRightAt : Int -> Action ()
turnRightAt line =
    Interop.exec "turn_right" line []
        |> Interop.map (always ())


{-| Says whether the cell ahead of the character is free.
-}
canMove : Action Bool
canMove =
    canMoveAt 0


canMoveAt : Int -> Action Bool
canMoveAt line =
    Interop.exec "can_move" line []
        |> Interop.map ((==) "true")


{-| Says whether the cell to the character's left is free.
-}
canTurnLeft : Action Bool
canTurnLeft =
    canTurnLeftAt 0


canTurnLeftAt : Int -> Action Bool
canTurnLeftAt line =
    Interop.exec "can_turn_left" line []
        |> Interop.map ((==) "true")


{-| Says whether the cell to the character's right is free.
-}
canTurnRight : Action Bool
canTurnRight =
    canTurnRightAt 0


canTurnRightAt : Int -> Action Bool
canTurnRightAt line =
    Interop.exec "can_turn_right" line []
        |> Interop.map ((==) "true")
