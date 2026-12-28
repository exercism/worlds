Red [title: "space-invaders"]

; The functions of the world. A program loads them with: do %space-invaders.red
; Each function takes the line of the call with /at, and the last line of this file lets every call in main.red pass its own.
; [no-trace] keeps the functions' own code out of a runner's line trace.

; Moves the laser cannon one position to the left.
move-left: func [[no-trace] /at line [integer!]] [
    interop/exec "move_left" any [line 0] []
    exit
]

; Moves the laser cannon one position to the right.
move-right: func [[no-trace] /at line [integer!]] [
    interop/exec "move_right" any [line 0] []
    exit
]

; Fires the laser upwards.
shoot: func [[no-trace] /at line [integer!]] [
    interop/exec "shoot" any [line 0] []
    exit
]

; Says whether an alien is above the laser cannon.
alien-above?: func [[no-trace] /at line [integer!]] [
    "true" = interop/exec "is_alien_above" any [line 0] []
]

interop/track [move-left move-right shoot alien-above?]
