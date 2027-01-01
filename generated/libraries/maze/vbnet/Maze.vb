Option Strict On

Imports System.Runtime.CompilerServices

Public Module Maze
    Public Sub Move(<CallerLineNumber> Optional line As Integer = 0)
        Interop.Exec("move", line)
    End Sub

    Public Sub TurnLeft(<CallerLineNumber> Optional line As Integer = 0)
        Interop.Exec("turn_left", line)
    End Sub

    Public Sub TurnRight(<CallerLineNumber> Optional line As Integer = 0)
        Interop.Exec("turn_right", line)
    End Sub

    Public Function CanMove(<CallerLineNumber> Optional line As Integer = 0) As Boolean
        Return Interop.Exec("can_move", line) = "true"
    End Function

    Public Function CanTurnLeft(<CallerLineNumber> Optional line As Integer = 0) As Boolean
        Return Interop.Exec("can_turn_left", line) = "true"
    End Function

    Public Function CanTurnRight(<CallerLineNumber> Optional line As Integer = 0) As Boolean
        Return Interop.Exec("can_turn_right", line) = "true"
    End Function
End Module
