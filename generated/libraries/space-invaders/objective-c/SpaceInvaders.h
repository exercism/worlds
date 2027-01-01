#import <Foundation/Foundation.h>

#import "Interop.h"

// Each function is a macro, so that __LINE__ is the line of the code that calls it.

// Moves the laser cannon one position to the left.
// void moveLeft(void)
#define moveLeft() ((void)[Interop exec:@"move_left" line:__LINE__ arguments:@[]])

// Moves the laser cannon one position to the right.
// void moveRight(void)
#define moveRight() ((void)[Interop exec:@"move_right" line:__LINE__ arguments:@[]])

// Fires the laser upwards.
// void shoot(void)
#define shoot() ((void)[Interop exec:@"shoot" line:__LINE__ arguments:@[]])

// Says whether an alien is above the laser cannon.
// BOOL isAlienAbove(void)
#define isAlienAbove() [[Interop exec:@"is_alien_above" line:__LINE__ arguments:@[]] isEqualToString:@"true"]
