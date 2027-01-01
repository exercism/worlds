. $PSScriptRoot/interop.ps1

# PowerShell runs an alias before a function with the same name, and `move` is its alias for `Move-Item`.
Remove-Item -Path 'Alias:move', 'Alias:turn-left', 'Alias:turn-right', 'Alias:can-move', 'Alias:can-turn-left', 'Alias:can-turn-right' -Force -ErrorAction Ignore

# Moves the character one cell forward.
function move {
    $null = ExecInterop 'move'
}

# Turns the character 90 degrees to its left.
function turn-left {
    $null = ExecInterop 'turn_left'
}

# Turns the character 90 degrees to its right.
function turn-right {
    $null = ExecInterop 'turn_right'
}

# Says whether the cell ahead of the character is free.
function can-move {
    (ExecInterop 'can_move') -eq 'true'
}

# Says whether the cell to the character's left is free.
function can-turn-left {
    (ExecInterop 'can_turn_left') -eq 'true'
}

# Says whether the cell to the character's right is free.
function can-turn-right {
    (ExecInterop 'can_turn_right') -eq 'true'
}
