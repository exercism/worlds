Red [title: "Scan and shoot"]

do %space-invaders.red

forever [
    while [alien-above?] [
        shoot
    ]
    move-right
]
