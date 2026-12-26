defmodule Cannon do
  import SpaceInvaders

  def clear do
    if alien_above?() do
      shoot()
      clear()
    else
      move_right()
      clear()
    end
  end
end

Cannon.clear()
