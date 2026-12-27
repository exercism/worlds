. $PSScriptRoot/maze.ps1

function walk($steps) {
    for ($i = 0; $i -lt $steps; $i++) {
        move
    }
}

walk 2
turn-left
walk 2
turn-left
walk 2
turn-right
walk 2
turn-right
walk 6
turn-left
walk 2
