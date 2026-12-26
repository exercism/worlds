import interop

__all__ = ["move_left", "move_right", "shoot", "is_alien_above"]


def move_left() -> None:
    interop.exec("move_left")


def move_right() -> None:
    interop.exec("move_right")


def shoot() -> None:
    interop.exec("shoot")


def is_alien_above() -> bool:
    return interop.exec("is_alien_above") == "true"
