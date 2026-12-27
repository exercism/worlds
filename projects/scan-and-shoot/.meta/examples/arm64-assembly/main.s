.text
.globl solution

// extern void solution(void);
solution:
        stp     x29, x30, [sp, #-16]!

.scan:
        bl      is_alien_above
        cbz     w0, .step
        bl      shoot
        b       .scan

.step:
        bl      move_right
        b       .scan
