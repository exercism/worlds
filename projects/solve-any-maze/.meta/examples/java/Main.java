import static exercism.Maze.*;

public class Main {
    public static void main(String[] args) {
        while (true) {
            if (canTurnLeft()) {
                turnLeft();
            } else if (canMove()) {
                // Keep going straight.
            } else if (canTurnRight()) {
                turnRight();
            } else {
                turnLeft();
                turnLeft();
            }

            move();
        }
    }
}
