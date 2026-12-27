include "maze";

def walk($steps): reduce range($steps) as $step (.; move);

walk(2)
| turn_left
| walk(2)
| turn_left
| walk(2)
| turn_right
| walk(2)
| turn_right
| walk(6)
| turn_left
| walk(2)
