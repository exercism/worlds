use maze.nu *

def walk [steps: int] {
  for _ in 1..$steps {
    move
  }
}

walk 2
turn-left
walk 2
turn-left
walk 2
turn-right
walk 2
turn-right
walk 6
turn-left
walk 2
