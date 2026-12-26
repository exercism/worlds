const space_invaders = @import("space_invaders.zig");

pub fn main() void {
    for ([_]u32{ 1, 2, 3, 3 }) |steps| {
        for (0..steps) |_| {
            space_invaders.moveRight();
        }
        space_invaders.shoot();
    }
}
