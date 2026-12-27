~ "maze.ua" ~ CanMove CanTurnLeft CanTurnRight Move TurnLeft TurnRight

# Turns to the first free direction: left, then ahead, then right, then back.
Turn ← ⨬(
  ⨬(
    ⨬(TurnLeft TurnLeft|TurnRight) CanTurnRight
  | # Keep going straight.
  ) CanMove
| TurnLeft
) CanTurnLeft

⍢(Move Turn|1)
