public static class Interop
{
    static readonly StreamWriter Calls = new(Environment.GetEnvironmentVariable("PROJECT_CALLS")!) { AutoFlush = true };
    static readonly StreamReader Replies = new(Environment.GetEnvironmentVariable("PROJECT_REPLIES")!);

    static Interop() => Exec("program_started", 0);

    public static string Exec(string name, int line, params object[] args)
    {
        var fields = new[] { name, line.ToString() }.Concat(args.Select(arg => arg is bool flag ? (flag ? "true" : "false") : arg.ToString()));
        Calls.WriteLine(string.Join("\t", fields));

        var reply = (Replies.ReadLine() ?? "").Split('\t', 2);
        if (reply[0] == "done") Environment.Exit(0);
        if (reply[0] != "ok") Environment.Exit(1);
        return reply.Length > 1 ? reply[1] : "";
    }
}
