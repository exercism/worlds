public static class Interop
{
    static readonly StreamWriter Calls = new(Environment.GetEnvironmentVariable("INTEROP_CALLS")!) { AutoFlush = true };
    static readonly StreamReader Replies = new(Environment.GetEnvironmentVariable("INTEROP_REPLIES")!);

    static Interop() => Exec("program_started", 0);

    public static string Exec(string name, int line, params object[] args)
    {
        var fields = new[] { name, line.ToString() }.Concat(args.Select(arg => arg is bool flag ? (flag ? "true" : "false") : Escape(arg.ToString()!)));
        Calls.WriteLine(string.Join("\t", fields));

        var reply = (Replies.ReadLine() ?? "").Split('\t', 2);
        if (reply[0] == "done") Environment.Exit(0);
        if (reply[0] != "ok") Environment.Exit(1);
        return reply.Length > 1 ? Unescape(reply[1]) : "";
    }

    // A tab or a new line inside a field would end the field or the line.
    static string Escape(string field) =>
        field.Replace("\\", "\\\\").Replace("\t", "\\t").Replace("\n", "\\n").Replace("\r", "\\r");

    static string Unescape(string field) =>
        System.Text.RegularExpressions.Regex.Replace(field, @"\\(.)", match => match.Groups[1].Value switch { "t" => "\t", "n" => "\n", "r" => "\r", var other => other });
}
