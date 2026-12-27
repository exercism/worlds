use crate::space_invaders::*;

#[executable]
fn main() {
    loop {
        while is_alien_above() {
            shoot();
        }
        move_right();
    }
}
