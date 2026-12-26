import static exercism.SpaceInvaders.*;

public class Main {
    public static void main(String[] args) {
        while (true) {
            while (isAlienAbove()) {
                shoot();
            }
            moveRight();
        }
    }
}
