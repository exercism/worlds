procedure Main()
   do while .T.
      if CanTurnLeft()
         TurnLeft()
      elseif CanMove()
         // Keep going straight.
      elseif CanTurnRight()
         TurnRight()
      else
         TurnLeft()
         TurnLeft()
      endif

      Move()
   enddo
return
