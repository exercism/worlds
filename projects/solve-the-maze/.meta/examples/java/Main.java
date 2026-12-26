import static exercism.Maze.*;

public class Main {
    static void walk(int steps) {
        for (int i = 0; i < steps; i++) {
            move();
        }
    }

    public static void main(String[] args) {
        walk(2);
        turnLeft();
        walk(2);
        turnLeft();
        walk(2);
        turnRight();
        walk(2);
        turnRight();
        walk(6);
        turnLeft();
        walk(2);
    }
}
