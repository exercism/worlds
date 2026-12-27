default rel

%include "maze.inc"

section .text
global solution

; extern void solution(void);
solution:
    sub rsp, 8

.next_cell:
    call can_turn_left
    test eax, eax
    jz .try_straight
    call turn_left
    jmp .step

.try_straight:
    call can_move
    test eax, eax
    jnz .step                   ; Keep going straight.

    call can_turn_right
    test eax, eax
    jz .turn_around
    call turn_right
    jmp .step

.turn_around:
    call turn_left
    call turn_left

.step:
    call move
    jmp .next_cell
