default rel

%include "maze.inc"

section .text
global solution

; extern void solution(void);
solution:
    sub rsp, 8                  ; Keep the stack at a multiple of 16 bytes for each call.

    ; Write your solution here.
    call move
    call move
    call turn_left

    add rsp, 8
    ret
