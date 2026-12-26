import static exercism.SpaceInvaders.*;

public class Main {
    public static void main(String[] args) {
        for (int steps : new int[] {1, 2, 3, 3}) {
            for (int i = 0; i < steps; i++) {
                moveRight();
            }
            shoot();
        }
    }
}
