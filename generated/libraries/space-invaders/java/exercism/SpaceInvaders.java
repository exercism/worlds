package exercism;

public final class SpaceInvaders {
    private SpaceInvaders() {
    }

    public static void moveLeft() {
        Interop.exec("move_left");
    }

    public static void moveRight() {
        Interop.exec("move_right");
    }

    public static void shoot() {
        Interop.exec("shoot");
    }

    public static boolean isAlienAbove() {
        return Interop.exec("is_alien_above").equals("true");
    }
}
