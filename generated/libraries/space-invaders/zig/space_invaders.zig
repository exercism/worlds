const std = @import("std");
const interop = @import("interop.zig");

/// Moves the laser cannon one position to the left.
pub noinline fn moveLeft() void {
    _ = interop.exec("move_left", @returnAddress(), .{});
}

/// Moves the laser cannon one position to the right.
pub noinline fn moveRight() void {
    _ = interop.exec("move_right", @returnAddress(), .{});
}

/// Fires the laser upwards.
pub noinline fn shoot() void {
    _ = interop.exec("shoot", @returnAddress(), .{});
}

/// Says whether an alien is above the laser cannon.
pub noinline fn isAlienAbove() bool {
    return std.mem.eql(u8, interop.exec("is_alien_above", @returnAddress(), .{}), "true");
}
