fun moveLeft() {
    Interop.exec("move_left")
}

fun moveRight() {
    Interop.exec("move_right")
}

fun shoot() {
    Interop.exec("shoot")
}

fun isAlienAbove(): Boolean =
    Interop.exec("is_alien_above") == "true"
