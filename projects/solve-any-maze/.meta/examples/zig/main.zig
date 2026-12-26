const maze = @import("maze.zig");

pub fn main() void {
    while (true) {
        if (maze.canTurnLeft()) {
            maze.turnLeft();
        } else if (maze.canMove()) {
            // Keep going straight.
        } else if (maze.canTurnRight()) {
            maze.turnRight();
        } else {
            maze.turnLeft();
            maze.turnLeft();
        }

        maze.move();
    }
}
