#import "Maze.h"

int main(void)
{
    while (YES) {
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
