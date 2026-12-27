use crate::maze::*;

fn walk(steps: u32) {
    for _ in 0..steps {
        move();
    }
}

#[executable]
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
