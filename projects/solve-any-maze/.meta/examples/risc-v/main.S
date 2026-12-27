.text
.globl solution

/* extern void solution(void); */
solution:
        addi    sp, sp, -16
        sw      ra, 12(sp)

.next_cell:
        call    can_turn_left
        beqz    a0, .try_straight
        call    turn_left
        j       .step

.try_straight:
        call    can_move
        bnez    a0, .step               /* Keep going straight. */

        call    can_turn_right
        beqz    a0, .turn_around
        call    turn_right
        j       .step

.turn_around:
        call    turn_left
        call    turn_left

.step:
        call    move
        j       .next_cell
