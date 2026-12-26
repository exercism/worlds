import interop

__all__ = ["move", "turn_left", "turn_right", "can_move", "can_turn_left", "can_turn_right"]


def move() -> None:
    interop.exec("move")


def turn_left() -> None:
    interop.exec("turn_left")


def turn_right() -> None:
    interop.exec("turn_right")


def can_move() -> bool:
    return interop.exec("can_move") == "true"


def can_turn_left() -> bool:
    return interop.exec("can_turn_left") == "true"


def can_turn_right() -> bool:
    return interop.exec("can_turn_right") == "true"
