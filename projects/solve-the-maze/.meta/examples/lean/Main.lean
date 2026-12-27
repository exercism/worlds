import Maze

def walk (steps : Nat) : IO Unit := do
  for _ in [0:steps] do
    move

def main : IO Unit := do
  walk 2
  turnLeft
  walk 2
  turnLeft
  walk 2
  turnRight
  walk 2
  turnRight
  walk 6
  turnLeft
  walk 2
