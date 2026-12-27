. $PSScriptRoot/interop.ps1

# PowerShell runs an alias before a function with the same name, and `move` is its alias for `Move-Item`.
Remove-Item -Path 'Alias:move-left', 'Alias:move-right', 'Alias:shoot', 'Alias:is-alien-above' -Force -ErrorAction Ignore

# Moves the laser cannon one position to the left.
function move-left {
    $null = ExecInterop 'move_left'
}

# Moves the laser cannon one position to the right.
function move-right {
    $null = ExecInterop 'move_right'
}

# Fires the laser upwards.
function shoot {
    $null = ExecInterop 'shoot'
}

# Says whether an alien is above the laser cannon.
function is-alien-above {
    (ExecInterop 'is_alien_above') -eq 'true'
}
