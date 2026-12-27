Red [title: "Solve any maze"]

do %maze.red

forever [
    case [
        can-turn-left? [turn-left]
        can-move? [
            ; Keep going straight.
        ]
        can-turn-right? [turn-right]
        true [
            turn-left
            turn-left
        ]
    ]

    move
]
