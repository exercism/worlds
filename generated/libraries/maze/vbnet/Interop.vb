Option Strict On

Imports System.IO

Public NotInheritable Class Interop
    Private Shared ReadOnly Calls As New StreamWriter(Environment.GetEnvironmentVariable("INTEROP_CALLS")) With {.AutoFlush = True}
    Private Shared ReadOnly Replies As New StreamReader(Environment.GetEnvironmentVariable("INTEROP_REPLIES"))

    Shared Sub New()
        Exec("program_started", 0)
    End Sub

    Public Shared Function Exec(name As String, line As Integer, ParamArray args As Object()) As String
        Dim fields = {name, line.ToString()}.Concat(args.Select(Function(arg) If(TypeOf arg Is Boolean, If(CBool(arg), "true", "false"), arg.ToString())))
        Calls.WriteLine(String.Join(vbTab, fields))

        Dim reply = If(Replies.ReadLine(), "").Split({vbTab}, 2, StringSplitOptions.None)
        If reply(0) = "done" Then Environment.Exit(0)
        If reply(0) <> "ok" Then Environment.Exit(1)
        Return If(reply.Length > 1, reply(1), "")
    End Function
End Class
