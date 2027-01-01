// Each function follows the standard calling convention, so call one with bl.
// Arguments go in x0 to x7, and a result comes back in x0.
// A number uses the 32-bit half of its register, such as w0.
// A boolean is 1 for true and 0 for false.
// A call may change x0 to x18 and x30. It keeps x19 to x29 and sp.

#include <stdlib.h>
#include <string.h>

#include "interop.h"

// The return address is in the code that made the call, and interop.c finds its line.
#define CALLER __builtin_return_address(0)

// bl move_left
__attribute__((noinline)) void move_left(void)
{
   exec_interop("move_left", CALLER, "");
}

// bl move_right
__attribute__((noinline)) void move_right(void)
{
   exec_interop("move_right", CALLER, "");
}

// bl shoot
__attribute__((noinline)) void shoot(void)
{
   exec_interop("shoot", CALLER, "");
}

// bl is_alien_above
// Returns a boolean in w0.
__attribute__((noinline)) int is_alien_above(void)
{
   const char *reply = exec_interop("is_alien_above", CALLER, "");
   return strcmp(reply, "true") == 0;
}
