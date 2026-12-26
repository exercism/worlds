#include "maze.h"

void walk(int steps) {
    for (int i = 0; i < steps; i++) {
        move();
    }
}

int main() {
    walk(2);
    turn_left();
    walk(2);
    turn_left();
    walk(2);
    turn_right();
    walk(2);
    turn_right();
    walk(6);
    turn_left();
    walk(2);
}
