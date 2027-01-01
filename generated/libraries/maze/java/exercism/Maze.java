package exercism;

public final class Maze {
    private Maze() {
    }

    public static void move() {
        Interop.exec("move");
    }

    public static void turnLeft() {
        Interop.exec("turn_left");
    }

    public static void turnRight() {
        Interop.exec("turn_right");
    }

    public static boolean canMove() {
        return Interop.exec("can_move").equals("true");
    }

    public static boolean canTurnLeft() {
        return Interop.exec("can_turn_left").equals("true");
    }

    public static boolean canTurnRight() {
        return Interop.exec("can_turn_right").equals("true");
    }
}
