require_relative "interop"

module SpaceInvaders
  def self.move_left
    Interop.exec("move_left")
    nil
  end

  def self.move_right
    Interop.exec("move_right")
    nil
  end

  def self.shoot
    Interop.exec("shoot")
    nil
  end

  def self.alien_above?
    reply = Interop.exec("is_alien_above")
    reply == "true"
  end
end
