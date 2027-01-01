def moveLeft(): Unit =
  Interop.exec("move_left")

def moveRight(): Unit =
  Interop.exec("move_right")

def shoot(): Unit =
  Interop.exec("shoot")

def isAlienAbove(): Boolean =
  Interop.exec("is_alien_above") == "true"
