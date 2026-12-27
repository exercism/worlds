use Maze;

loop {
    if can-turn-left() {
        turn-left;
    }
    elsif can-move() {
        # Keep going straight.
    }
    elsif can-turn-right() {
        turn-right;
    }
    else {
        turn-left;
        turn-left;
    }

    move;
}
