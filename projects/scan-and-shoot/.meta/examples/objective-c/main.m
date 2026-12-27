#import "SpaceInvaders.h"

int main(void)
{
    while (YES) {
        while (isAlienAbove()) {
            shoot();
        }
        moveRight();
    }
}
