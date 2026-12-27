#import "Maze.h"

static void walk(int steps)
{
    for (int i = 0; i < steps; i++) {
        move();
    }
}

int main(void)
{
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
    return 0;
}
