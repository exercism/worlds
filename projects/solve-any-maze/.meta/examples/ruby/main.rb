require_relative "maze"

loop do
  if Maze.can_turn_left?
    Maze.turn_left
  elsif Maze.can_move?
    # Keep going straight.
  elsif Maze.can_turn_right?
    Maze.turn_right
  else
    2.times { Maze.turn_left }
  end

  Maze.move
end
