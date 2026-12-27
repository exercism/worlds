import maze

pub fn main() {
  walk(2)
  maze.turn_left()
  walk(2)
  maze.turn_left()
  walk(2)
  maze.turn_right()
  walk(2)
  maze.turn_right()
  walk(6)
  maze.turn_left()
  walk(2)
}

fn walk(steps: Int) -> Nil {
  case steps {
    0 -> Nil
    _ -> {
      maze.move()
      walk(steps - 1)
    }
  }
}
