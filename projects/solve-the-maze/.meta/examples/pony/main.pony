use "maze"

actor Main
  new create(env: Env) =>
    let maze = Maze(env)

    walk(maze, 2)
    maze.turn_left()
    walk(maze, 2)
    maze.turn_left()
    walk(maze, 2)
    maze.turn_right()
    walk(maze, 2)
    maze.turn_right()
    walk(maze, 6)
    maze.turn_left()
    walk(maze, 2)

  fun walk(maze: Maze, steps: USize) =>
    var taken: USize = 0
    while taken < steps do
      maze.move()
      taken = taken + 1
    end
