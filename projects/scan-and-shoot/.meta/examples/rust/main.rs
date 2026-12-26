mod space_invaders;
use space_invaders::*;

fn main() {
    loop {
        while is_alien_above() {
            shoot();
        }
        move_right();
    }
}
