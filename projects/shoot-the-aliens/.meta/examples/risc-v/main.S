.section .rodata
steps:  .word   1, 2, 3, 3

.text
.globl solution

/* extern void solution(void); */
solution:
        addi    sp, sp, -16
        sw      ra, 12(sp)
        sw      s0, 8(sp)
        sw      s1, 4(sp)
        li      s0, 0                   /* Which entry of steps comes next. */

.next_alien:
        la      t0, steps
        slli    t1, s0, 2
        add     t0, t0, t1
        lw      s1, 0(t0)

.step:
        call    move_right
        addi    s1, s1, -1
        bnez    s1, .step

        call    shoot
        addi    s0, s0, 1
        li      t0, 4
        bne     s0, t0, .next_alien

        lw      s1, 4(sp)
        lw      s0, 8(sp)
        lw      ra, 12(sp)
        addi    sp, sp, 16
        ret
