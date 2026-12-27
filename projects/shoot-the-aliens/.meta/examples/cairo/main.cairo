use crate::space_invaders::*;

#[executable]
fn main() {
    for steps in array![1_u32, 2, 3, 3] {
        for _ in 0..steps {
            move_right();
        }
        shoot();
    }
}
