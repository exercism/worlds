include "space_invaders";

def right($steps): reduce range($steps) as $step (.; move_right);

reduce (1, 2, 3, 3) as $steps (.; right($steps) | shoot)
