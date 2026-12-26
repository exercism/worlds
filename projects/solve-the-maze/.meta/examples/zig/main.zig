const maze = @import("maze.zig");

fn walk(steps: u32) void {
    for (0..steps) |_| {
        maze.move();
    }
}

pub fn main() void {
    walk(2);
    maze.turnLeft();
    walk(2);
    maze.turnLeft();
    walk(2);
    maze.turnRight();
    walk(2);
    maze.turnRight();
    walk(6);
    maze.turnLeft();
    walk(2);
}
