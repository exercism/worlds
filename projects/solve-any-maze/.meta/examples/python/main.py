from maze import *

while True:
    if can_turn_left():
        turn_left()
    elif can_move():
        pass  # Keep going straight.
    elif can_turn_right():
        turn_right()
    else:
        turn_left()
        turn_left()

    move()
