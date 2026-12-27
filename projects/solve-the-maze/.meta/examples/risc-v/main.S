.text
.globl solution

/* Moves forward a0 times. */
walk:
        addi    sp, sp, -16
        sw      ra, 12(sp)
        sw      s0, 8(sp)
        mv      s0, a0

.step:
        beqz    s0, .walked
        call    move
        addi    s0, s0, -1
        j       .step

.walked:
        lw      s0, 8(sp)
        lw      ra, 12(sp)
        addi    sp, sp, 16
        ret

/* extern void solution(void); */
solution:
        addi    sp, sp, -16
        sw      ra, 12(sp)

        li      a0, 2
        call    walk
        call    turn_left
        li      a0, 2
        call    walk
        call    turn_left
        li      a0, 2
        call    walk
        call    turn_right
        li      a0, 2
        call    walk
        call    turn_right
        li      a0, 6
        call    walk
        call    turn_left
        li      a0, 2
        call    walk

        lw      ra, 12(sp)
        addi    sp, sp, 16
        ret
