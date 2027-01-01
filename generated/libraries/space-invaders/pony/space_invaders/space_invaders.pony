use "../interop"

class SpaceInvaders
  """
  The world, which a program makes once from its `Env`.
  Each function's last parameter fills itself in with the place in the code
  that calls it.
  """
  let _interop: Interop

  new create(env: Env) =>
    _interop = Interop(env)

  fun ref move_left(loc: SourceLoc = __loc) =>
    """
    Moves the laser cannon one position to the left.
    """
    _interop.exec("move_left", loc.line())

  fun ref move_right(loc: SourceLoc = __loc) =>
    """
    Moves the laser cannon one position to the right.
    """
    _interop.exec("move_right", loc.line())

  fun ref shoot(loc: SourceLoc = __loc) =>
    """
    Fires the laser upwards.
    """
    _interop.exec("shoot", loc.line())

  fun ref is_alien_above(loc: SourceLoc = __loc): Bool =>
    """
    Says whether an alien is above the laser cannon.
    """
    _interop.exec("is_alien_above", loc.line()) == "true"
