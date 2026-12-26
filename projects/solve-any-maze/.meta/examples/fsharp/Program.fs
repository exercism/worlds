open Maze

while true do
    if canTurnLeft () then
        turnLeft ()
    elif canMove () then
        () // Keep going straight.
    elif canTurnRight () then
        turnRight ()
    else
        turnLeft ()
        turnLeft ()

    move ()
