#include <vector>

#include "space_invaders.h"

int main() {
    std::vector<int> steps{1, 2, 3, 3};

    for (int count : steps) {
        for (int i = 0; i < count; i++) {
            move_right();
        }
        shoot();
    }
}
