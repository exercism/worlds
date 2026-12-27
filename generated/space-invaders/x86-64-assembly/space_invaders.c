// Each function follows the standard calling convention, so the call instruction calls it.
// Arguments go in rdi, rsi, rdx, rcx, r8 and r9, and a result comes back in rax.
// A number uses the 32-bit half of its register, such as edi or eax.
// A boolean is 1 for true and 0 for false.
// A call may change rax, rcx, rdx, rsi, rdi and r8 to r11. It keeps rbx, rbp, rsp and r12 to r15.

#include <stdlib.h>
#include <string.h>

#include "interop.h"

// The return address is in the code that made the call, and interop.c finds its line.
#define CALLER __builtin_return_address(0)

// The calling convention asks for a stack at a multiple of 16 bytes before each call.
// Each function lines the stack up again itself, so a call from a stack that is 8 bytes out still works.
#define WORLD_FUNCTION __attribute__((noinline, force_align_arg_pointer))

// call move_left
WORLD_FUNCTION void move_left(void)
{
   exec_interop("move_left", CALLER, "");
}

// call move_right
WORLD_FUNCTION void move_right(void)
{
   exec_interop("move_right", CALLER, "");
}

// call shoot
WORLD_FUNCTION void shoot(void)
{
   exec_interop("shoot", CALLER, "");
}

// call is_alien_above
// Returns a boolean in eax.
WORLD_FUNCTION int is_alien_above(void)
{
   const char *reply = exec_interop("is_alien_above", CALLER, "");
   return strcmp(reply, "true") == 0;
}
