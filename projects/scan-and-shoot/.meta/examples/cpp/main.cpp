#include "space_invaders.h"

int main() {
    while (true) {
        while (is_alien_above()) {
            shoot();
        }
        move_right();
    }
}
