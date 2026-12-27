#import "SpaceInvaders.h"

int main(void)
{
    @autoreleasepool {
        NSArray *steps = @[@1, @2, @3, @3];

        for (NSNumber *count in steps) {
            for (NSInteger i = 0; i < count.integerValue; i++) {
                moveRight();
            }
            shoot();
        }
    }
    return 0;
}
