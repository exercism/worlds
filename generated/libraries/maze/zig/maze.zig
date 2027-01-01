const std = @import("std");
const interop = @import("interop.zig");

/// Moves the character one cell forward.
pub noinline fn move() void {
    _ = interop.exec("move", @returnAddress(), .{});
}

/// Turns the character 90 degrees to its left.
pub noinline fn turnLeft() void {
    _ = interop.exec("turn_left", @returnAddress(), .{});
}

/// Turns the character 90 degrees to its right.
pub noinline fn turnRight() void {
    _ = interop.exec("turn_right", @returnAddress(), .{});
}

/// Says whether the cell ahead of the character is free.
pub noinline fn canMove() bool {
    return std.mem.eql(u8, interop.exec("can_move", @returnAddress(), .{}), "true");
}

/// Says whether the cell to the character's left is free.
pub noinline fn canTurnLeft() bool {
    return std.mem.eql(u8, interop.exec("can_turn_left", @returnAddress(), .{}), "true");
}

/// Says whether the cell to the character's right is free.
pub noinline fn canTurnRight() bool {
    return std.mem.eql(u8, interop.exec("can_turn_right", @returnAddress(), .{}), "true");
}
