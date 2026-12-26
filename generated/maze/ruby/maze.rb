require_relative "interop"

def move
  Interop.exec("move")
  nil
end

def turn_left
  Interop.exec("turn_left")
  nil
end

def turn_right
  Interop.exec("turn_right")
  nil
end

def can_move?
  reply = Interop.exec("can_move")
  reply == "true"
end

def can_turn_left?
  reply = Interop.exec("can_turn_left")
  reply == "true"
end

def can_turn_right?
  reply = Interop.exec("can_turn_right")
  reply == "true"
end
