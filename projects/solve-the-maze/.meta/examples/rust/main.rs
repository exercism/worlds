mod maze;
use maze::*;

fn walk(steps: u32) {
    for _ in 0..steps {
        move_();
    }
}

fn main() {
    walk(2);
    turn_left();
    walk(2);
    turn_left();
    walk(2);
    turn_right();
    walk(2);
    turn_right();
    walk(6);
    turn_left();
    walk(2);
}
