require_relative "interop"

module Maze
  def self.move
    Interop.exec("move")
    nil
  end

  def self.turn_left
    Interop.exec("turn_left")
    nil
  end

  def self.turn_right
    Interop.exec("turn_right")
    nil
  end

  def self.can_move?
    reply = Interop.exec("can_move")
    reply == "true"
  end

  def self.can_turn_left?
    reply = Interop.exec("can_turn_left")
    reply == "true"
  end

  def self.can_turn_right?
    reply = Interop.exec("can_turn_right")
    reply == "true"
  end
end
