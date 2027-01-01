import Interop

-- Lean fills in `caller` where the student's code names the function, so each call carries its line.

def moveLeft (caller : Interop.Caller := by exact interop_caller%) : IO Unit :=
  discard <| Interop.exec "move_left" caller []

def moveRight (caller : Interop.Caller := by exact interop_caller%) : IO Unit :=
  discard <| Interop.exec "move_right" caller []

def shoot (caller : Interop.Caller := by exact interop_caller%) : IO Unit :=
  discard <| Interop.exec "shoot" caller []

def isAlienAbove (caller : Interop.Caller := by exact interop_caller%) : IO Bool :=
  (· == "true") <$> Interop.exec "is_alien_above" caller []
