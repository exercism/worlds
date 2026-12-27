import space_invaders.{is_alien_above, move_right, shoot}

pub fn main() {
  case is_alien_above() {
    True -> shoot()
    False -> move_right()
  }
  main()
}
