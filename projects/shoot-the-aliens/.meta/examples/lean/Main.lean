import SpaceInvaders

def main : IO Unit := do
  for steps in [1, 2, 3, 3] do
    for _ in [0:steps] do
      moveRight
    shoot
