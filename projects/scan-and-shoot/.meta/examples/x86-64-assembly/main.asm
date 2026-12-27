default rel

%include "space_invaders.inc"

section .text
global solution

; extern void solution(void);
solution:
    sub rsp, 8

.scan:
    call is_alien_above
    test eax, eax
    jz .step
    call shoot
    jmp .scan

.step:
    call move_right
    jmp .scan
