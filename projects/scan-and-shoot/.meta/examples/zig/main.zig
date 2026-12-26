const space_invaders = @import("space_invaders.zig");

pub fn main() void {
    while (true) {
        while (space_invaders.isAlienAbove()) {
            space_invaders.shoot();
        }
        space_invaders.moveRight();
    }
}
