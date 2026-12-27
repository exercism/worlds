procedure Main()
   local gaps := { 1, 2, 3, 3 }
   local gap, step

   for each gap in gaps
      for step := 1 to gap
         MoveRight()
      next
      Shoot()
   next
return
