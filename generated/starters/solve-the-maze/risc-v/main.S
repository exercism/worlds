.text
.globl solution

/* extern void solution(void); */
solution:
        addi    sp, sp, -16
        sw      ra, 12(sp)              /* Save the return address, because call replaces it. */

        /* Write your solution here. */
        call    move
        call    move
        call    turn_left

        lw      ra, 12(sp)
        addi    sp, sp, 16
        ret
