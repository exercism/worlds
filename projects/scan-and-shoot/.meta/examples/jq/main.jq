include "space_invaders";

def shoot_column: if is_alien_above then shoot | shoot_column else . end;

def play: shoot_column | move_right | play;

play
