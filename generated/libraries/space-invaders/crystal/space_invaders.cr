require "./interop"

# Moves the laser cannon one position to the left.
def move_left(line : Int32 = __LINE__) : Nil
  Interop.exec("move_left", line)
  nil
end

# Moves the laser cannon one position to the right.
def move_right(line : Int32 = __LINE__) : Nil
  Interop.exec("move_right", line)
  nil
end

# Fires the laser upwards.
def shoot(line : Int32 = __LINE__) : Nil
  Interop.exec("shoot", line)
  nil
end

# Says whether an alien is above the laser cannon.
def alien_above?(line : Int32 = __LINE__) : Bool
  Interop.exec("is_alien_above", line) == "true"
end
