procedure Main()
   Walk(2)
   TurnLeft()
   Walk(2)
   TurnLeft()
   Walk(2)
   TurnRight()
   Walk(2)
   TurnRight()
   Walk(6)
   TurnLeft()
   Walk(2)
return

procedure Walk(steps)
   local step

   for step := 1 to steps
      Move()
   next
return
