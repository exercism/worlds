default rel

%include "maze.inc"

section .text
global solution

; Moves forward edi times.
walk:
    push rbx
    mov ebx, edi

.step:
    test ebx, ebx
    jz .walked
    call move
    dec ebx
    jmp .step

.walked:
    pop rbx
    ret

; extern void solution(void);
solution:
    sub rsp, 8

    mov edi, 2
    call walk
    call turn_left
    mov edi, 2
    call walk
    call turn_left
    mov edi, 2
    call walk
    call turn_right
    mov edi, 2
    call walk
    call turn_right
    mov edi, 6
    call walk
    call turn_left
    mov edi, 2
    call walk

    add rsp, 8
    ret
