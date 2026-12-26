#pragma once

#include <string>

#include "interop.h"

// Each function's last parameter fills itself in with the line of the code that calls it.

inline void move_left(interop::Caller at = interop::Caller::here()) {
    interop::exec("move_left", at, {});
}

inline void move_right(interop::Caller at = interop::Caller::here()) {
    interop::exec("move_right", at, {});
}

inline void shoot(interop::Caller at = interop::Caller::here()) {
    interop::exec("shoot", at, {});
}

inline bool is_alien_above(interop::Caller at = interop::Caller::here()) {
    return interop::exec("is_alien_above", at, {}) == "true";
}
