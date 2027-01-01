use "maze"

actor Main
  new create(env: Env) =>
    let maze = Maze(env)

    // Write your solution here.
    maze.move()
    maze.move()
    maze.turn_left()
