.text
.globl solution

// extern void solution(void);
solution:
        stp     x29, x30, [sp, #-16]!   // Save the return address, because bl replaces it.

        // Write your solution here.
        bl      move_right

        ldp     x29, x30, [sp], #16
        ret
