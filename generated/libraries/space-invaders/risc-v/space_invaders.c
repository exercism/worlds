// Each function follows the standard calling convention, so call one with call.
// Arguments go in a0 to a7, and a result comes back in a0.
// A boolean is 1 for true and 0 for false.
// A call may change ra, t0 to t6 and a0 to a7. It keeps sp and s0 to s11.

#include <stdlib.h>
#include <string.h>

#include "interop.h"

// The return address is in the code that made the call, and interop.c finds its line.
#define CALLER __builtin_return_address(0)

// call move_left
__attribute__((noinline)) void move_left(void)
{
   exec_interop("move_left", CALLER, "");
}

// call move_right
__attribute__((noinline)) void move_right(void)
{
   exec_interop("move_right", CALLER, "");
}

// call shoot
__attribute__((noinline)) void shoot(void)
{
   exec_interop("shoot", CALLER, "");
}

// call is_alien_above
// Returns a boolean in a0.
__attribute__((noinline)) int is_alien_above(void)
{
   const char *reply = exec_interop("is_alien_above", CALLER, "");
   return strcmp(reply, "true") == 0;
}
