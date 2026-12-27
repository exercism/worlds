import Maze

def turn : IO Unit := do
  if ← canTurnLeft then
    turnLeft
  else if ← canMove then
    pure () -- Keep going straight.
  else if ← canTurnRight then
    turnRight
  else
    turnLeft
    turnLeft

def main : IO Unit := do
  repeat
    turn
    move
