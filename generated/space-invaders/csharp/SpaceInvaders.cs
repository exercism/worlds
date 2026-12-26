using System.Runtime.CompilerServices;

public static class SpaceInvaders
{
    public static void MoveLeft([CallerLineNumber] int line = 0) =>
        Interop.Exec("move_left", line);

    public static void MoveRight([CallerLineNumber] int line = 0) =>
        Interop.Exec("move_right", line);

    public static void Shoot([CallerLineNumber] int line = 0) =>
        Interop.Exec("shoot", line);

    public static bool IsAlienAbove([CallerLineNumber] int line = 0) =>
        Interop.Exec("is_alien_above", line) == "true";
}
