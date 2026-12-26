using System.Runtime.CompilerServices;

public static class Maze
{
    public static void Move([CallerLineNumber] int line = 0) =>
        Interop.Exec("move", line);

    public static void TurnLeft([CallerLineNumber] int line = 0) =>
        Interop.Exec("turn_left", line);

    public static void TurnRight([CallerLineNumber] int line = 0) =>
        Interop.Exec("turn_right", line);

    public static bool CanMove([CallerLineNumber] int line = 0) =>
        Interop.Exec("can_move", line) == "true";

    public static bool CanTurnLeft([CallerLineNumber] int line = 0) =>
        Interop.Exec("can_turn_left", line) == "true";

    public static bool CanTurnRight([CallerLineNumber] int line = 0) =>
        Interop.Exec("can_turn_right", line) == "true";
}
