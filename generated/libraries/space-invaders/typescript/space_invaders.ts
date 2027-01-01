import * as Interop from "./interop.ts";

// Moves the laser cannon one position to the left.
export function moveLeft(): void {
  Interop.exec("move_left");
}

// Moves the laser cannon one position to the right.
export function moveRight(): void {
  Interop.exec("move_right");
}

// Fires the laser upwards.
export function shoot(): void {
  Interop.exec("shoot");
}

// Says whether an alien is above the laser cannon.
export function isAlienAbove(): boolean {
  return Interop.exec("is_alien_above") === "true";
}

