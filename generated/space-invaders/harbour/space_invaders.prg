// Each function passes ProcLine(1), which is the line of the code that called it.

// Moves the laser cannon one position to the left.
function MoveLeft()
   ExecInterop("move_left", ProcLine(1))
return nil

// Moves the laser cannon one position to the right.
function MoveRight()
   ExecInterop("move_right", ProcLine(1))
return nil

// Fires the laser upwards.
function Shoot()
   ExecInterop("shoot", ProcLine(1))
return nil

// Says whether an alien is above the laser cannon.
function IsAlienAbove()
return ExecInterop("is_alien_above", ProcLine(1)) == "true"
