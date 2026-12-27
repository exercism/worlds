use "maze"

actor Main
  new create(env: Env) =>
    let maze = Maze(env)

    while true do
      if maze.can_turn_left() then
        maze.turn_left()
      elseif maze.can_move() then
        None // Keep going straight.
      elseif maze.can_turn_right() then
        maze.turn_right()
      else
        maze.turn_left()
        maze.turn_left()
      end

      maze.move()
    end
