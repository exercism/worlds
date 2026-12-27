import SpaceInvaders

def main : IO Unit := do
  repeat
    while ← isAlienAbove do
      shoot
    moveRight
