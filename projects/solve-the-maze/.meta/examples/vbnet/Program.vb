Module Program
    Sub Walk(steps As Integer)
        For i = 1 To steps
            Move()
        Next
    End Sub

    Sub Main()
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
    End Sub
End Module
