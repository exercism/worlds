require_relative "interop"

def move_left
  Interop.exec("move_left")
  nil
end

def move_right
  Interop.exec("move_right")
  nil
end

def shoot
  Interop.exec("shoot")
  nil
end

def alien_above?
  reply = Interop.exec("is_alien_above")
  reply == "true"
end
