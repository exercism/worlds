; %include "space_invaders.inc" declares each function, so that a program can call it.
; space_invaders.c holds the functions, and says which register holds each argument and result.

extern move_left
extern move_right
extern shoot
extern is_alien_above
