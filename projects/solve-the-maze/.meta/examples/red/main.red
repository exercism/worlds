Red [title: "Solve the maze"]

do %maze.red

walk: func [steps [integer!]] [
    loop steps [
        move
    ]
]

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
