. $PSScriptRoot/maze.ps1

while ($true) {
    if (can-turn-left) {
        turn-left
    } elseif (can-move) {
        # Keep going straight.
    } elseif (can-turn-right) {
        turn-right
    } else {
        turn-left
        turn-left
    }

    move
}
