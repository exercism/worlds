default rel

%include "space_invaders.inc"

section .rodata
steps: dd 1, 2, 3, 3

section .text
global solution

; extern void solution(void);
solution:
    push rbx
    push r12
    sub rsp, 8
    xor ebx, ebx                ; Which entry of steps comes next.

.next_alien:
    lea rax, [steps]
    mov r12d, [rax + rbx * 4]

.step:
    call move_right
    dec r12d
    jnz .step

    call shoot
    inc ebx
    cmp ebx, 4
    jne .next_alien

    add rsp, 8
    pop r12
    pop rbx
    ret
