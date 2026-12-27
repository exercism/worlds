.text
.globl solution

// extern void solution(void);
solution:
        stp     x29, x30, [sp, #-16]!

.next_cell:
        bl      can_turn_left
        cbz     w0, .try_straight
        bl      turn_left
        b       .step

.try_straight:
        bl      can_move
        cbnz    w0, .step               // Keep going straight.

        bl      can_turn_right
        cbz     w0, .turn_around
        bl      turn_right
        b       .step

.turn_around:
        bl      turn_left
        bl      turn_left

.step:
        bl      move
        b       .next_cell
