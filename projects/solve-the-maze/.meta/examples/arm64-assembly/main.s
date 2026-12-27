.text
.globl solution

// Moves forward w0 times.
walk:
        stp     x29, x30, [sp, #-32]!
        str     x19, [sp, #16]
        mov     w19, w0

.step:
        cbz     w19, .walked
        bl      move
        sub     w19, w19, #1
        b       .step

.walked:
        ldr     x19, [sp, #16]
        ldp     x29, x30, [sp], #32
        ret

// extern void solution(void);
solution:
        stp     x29, x30, [sp, #-16]!

        mov     w0, #2
        bl      walk
        bl      turn_left
        mov     w0, #2
        bl      walk
        bl      turn_left
        mov     w0, #2
        bl      walk
        bl      turn_right
        mov     w0, #2
        bl      walk
        bl      turn_right
        mov     w0, #6
        bl      walk
        bl      turn_left
        mov     w0, #2
        bl      walk

        ldp     x29, x30, [sp], #16
        ret
