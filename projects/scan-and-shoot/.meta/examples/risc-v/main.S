.text
.globl solution

/* extern void solution(void); */
solution:
        addi    sp, sp, -16
        sw      ra, 12(sp)

.scan:
        call    is_alien_above
        beqz    a0, .step
        call    shoot
        j       .scan

.step:
        call    move_right
        j       .scan
