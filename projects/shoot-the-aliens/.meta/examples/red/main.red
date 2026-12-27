Red [title: "Shoot the aliens"]

do %space-invaders.red

foreach steps [1 2 3 3] [
    loop steps [
        move-right
    ]
    shoot
]
