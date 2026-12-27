. $PSScriptRoot/space-invaders.ps1

foreach ($steps in 1, 2, 3, 3) {
    for ($i = 0; $i -lt $steps; $i++) {
        move-right
    }
    shoot
}
