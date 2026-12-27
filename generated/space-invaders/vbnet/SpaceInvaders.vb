Option Strict On

Imports System.Runtime.CompilerServices

Public Module SpaceInvaders
    Public Sub MoveLeft(<CallerLineNumber> Optional line As Integer = 0)
        Interop.Exec("move_left", line)
    End Sub

    Public Sub MoveRight(<CallerLineNumber> Optional line As Integer = 0)
        Interop.Exec("move_right", line)
    End Sub

    Public Sub Shoot(<CallerLineNumber> Optional line As Integer = 0)
        Interop.Exec("shoot", line)
    End Sub

    Public Function IsAlienAbove(<CallerLineNumber> Optional line As Integer = 0) As Boolean
        Return Interop.Exec("is_alien_above", line) = "true"
    End Function
End Module
