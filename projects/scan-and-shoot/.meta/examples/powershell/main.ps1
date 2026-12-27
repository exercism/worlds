. $PSScriptRoot/space-invaders.ps1

while ($true) {
    while (is-alien-above) {
        shoot
    }
    move-right
}
