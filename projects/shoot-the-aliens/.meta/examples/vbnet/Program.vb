Module Program
    Sub Main()
        For Each steps In {1, 2, 3, 3}
            For i = 1 To steps
                MoveRight()
            Next
            Shoot()
        Next
    End Sub
End Module
