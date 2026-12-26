mod space_invaders;
use space_invaders::*;

fn main() {
    for steps in [1, 2, 3, 3] {
        for _ in 0..steps {
            move_right();
        }
        shoot();
    }
}
