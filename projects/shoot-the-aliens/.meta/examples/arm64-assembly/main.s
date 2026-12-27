.section .rodata
steps:  .word   1, 2, 3, 3

.text
.globl solution

// extern void solution(void);
solution:
        stp     x29, x30, [sp, #-32]!
        stp     x19, x20, [sp, #16]
        mov     w19, #0                 // Which entry of steps comes next.

.next_alien:
        adrp    x1, steps
        add     x1, x1, :lo12:steps
        ldr     w20, [x1, w19, uxtw #2]

.step:
        bl      move_right
        subs    w20, w20, #1
        b.ne    .step

        bl      shoot
        add     w19, w19, #1
        cmp     w19, #4
        b.ne    .next_alien

        ldp     x19, x20, [sp, #16]
        ldp     x29, x30, [sp], #32
        ret
