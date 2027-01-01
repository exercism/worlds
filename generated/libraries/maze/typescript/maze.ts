import * as Interop from "./interop.ts";

// Moves the character one cell forward.
export function move(): void {
  Interop.exec("move");
}

// Turns the character 90 degrees to its left.
export function turnLeft(): void {
  Interop.exec("turn_left");
}

// Turns the character 90 degrees to its right.
export function turnRight(): void {
  Interop.exec("turn_right");
}

// Says whether the cell ahead of the character is free.
export function canMove(): boolean {
  return Interop.exec("can_move") === "true";
}

// Says whether the cell to the character's left is free.
export function canTurnLeft(): boolean {
  return Interop.exec("can_turn_left") === "true";
}

// Says whether the cell to the character's right is free.
export function canTurnRight(): boolean {
  return Interop.exec("can_turn_right") === "true";
}

