-- Import this file to act in the world.
--
-- Your program gets the world as a value, and each function here takes the world
-- and gives back the world as it is after the call. A function that answers a
-- question gives back the world and the answer.
--
-- Each function has a twin that ends in `_at` and takes the line of the call.
-- The build writes the twin in place of each use in your code, so every call carries its line.

local import "interop"

-- The world. A function uses up the world you give it (the `*` says so),
-- so always carry on with the world it gives back.
type world = interop.world

-- Moves the laser cannon one position to the left.
def move_left_at (line: i64) (w: *world) : *world =
  (interop.exec w "move_left" line "").0

def move_left (w: *world) : *world =
  move_left_at 0 w

-- Moves the laser cannon one position to the right.
def move_right_at (line: i64) (w: *world) : *world =
  (interop.exec w "move_right" line "").0

def move_right (w: *world) : *world =
  move_right_at 0 w

-- Fires the laser upwards.
def shoot_at (line: i64) (w: *world) : *world =
  (interop.exec w "shoot" line "").0

def shoot (w: *world) : *world =
  shoot_at 0 w

-- Says whether an alien is above the laser cannon.
def is_alien_above_at (line: i64) (w: *world) : (*world, bool) =
  let (w, value) = interop.exec w "is_alien_above" line ""
  in (w, value != 0)

def is_alien_above (w: *world) : (*world, bool) =
  is_alien_above_at 0 w
