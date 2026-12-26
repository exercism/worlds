defmodule Solver do
  import Maze

  def solve do
    cond do
      can_turn_left?() -> turn_left()
      # Keep going straight.
      can_move?() -> :ok
      can_turn_right?() -> turn_right()
      true -> turn_around()
    end

    move()
    solve()
  end

  defp turn_around do
    turn_left()
    turn_left()
  end
end

Solver.solve()
