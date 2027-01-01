// These functions are ready to use in your code, as spaceInvaders.moveLeft() and so on.
declare namespace spaceInvaders {
  // Moves the laser cannon one position to the left.
  function moveLeft(): void;

  // Moves the laser cannon one position to the right.
  function moveRight(): void;

  // Fires the laser upwards.
  function shoot(): void;

  // Says whether an alien is above the laser cannon.
  function isAlienAbove(): boolean;
}
