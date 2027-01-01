/* Moves the laser cannon one position to the left. */
let moveLeft = (): unit =>
  ignore(Interop.exec("move_left", [||]));

/* Moves the laser cannon one position to the right. */
let moveRight = (): unit =>
  ignore(Interop.exec("move_right", [||]));

/* Fires the laser upwards. */
let shoot = (): unit =>
  ignore(Interop.exec("shoot", [||]));

/* Says whether an alien is above the laser cannon. */
let isAlienAbove = (): bool =>
  Interop.exec("is_alien_above", [||]) == "true";
