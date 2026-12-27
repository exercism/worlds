import maze

pub fn main() {
  case maze.can_turn_left(), maze.can_move(), maze.can_turn_right() {
    True, _, _ -> maze.turn_left()
    // Keep going straight.
    _, True, _ -> Nil
    _, _, True -> maze.turn_right()
    _, _, _ -> turn_around()
  }
  maze.move()
  main()
}

fn turn_around() -> Nil {
  maze.turn_left()
  maze.turn_left()
}
