Module Program
    Sub Main()
        While True
            If CanTurnLeft() Then
                TurnLeft()
            ElseIf CanMove() Then
                ' Keep going straight.
            ElseIf CanTurnRight() Then
                TurnRight()
            Else
                TurnLeft()
                TurnLeft()
            End If

            Move()
        End While
    End Sub
End Module
