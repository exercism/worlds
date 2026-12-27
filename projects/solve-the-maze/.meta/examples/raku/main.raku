use Maze;

sub walk($steps) {
    move for ^$steps;
}

walk 2;
turn-left;
walk 2;
turn-left;
walk 2;
turn-right;
walk 2;
turn-right;
walk 6;
turn-left;
walk 2;
