default rel

%include "space_invaders.inc"

section .text
global solution

; extern void solution(void);
solution:
    sub rsp, 8                  ; Keep the stack at a multiple of 16 bytes for each call.

    ; Write your solution here.
    call move_right

    add rsp, 8
    ret
