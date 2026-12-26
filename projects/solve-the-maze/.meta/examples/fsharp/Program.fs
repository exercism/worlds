open Maze

let walk steps =
    for _ in 1..steps do
        move ()

walk 2
turnLeft ()
walk 2
turnLeft ()
walk 2
turnRight ()
walk 2
turnRight ()
walk 6
turnLeft ()
walk 2
