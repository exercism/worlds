import gleam/list
import space_invaders

pub fn main() {
  list.each([1, 2, 3, 3], fn(steps) {
    list.each(list.range(1, steps), fn(_) { space_invaders.move_right() })
    space_invaders.shoot()
  })
}
