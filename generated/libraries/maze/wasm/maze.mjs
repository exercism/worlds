// The functions a program can import from "maze".
// Every number is an i32, and a boolean is an i32 that is 1 for true and 0 for false.
// A string a program passes is two numbers: where its bytes start in the memory exported as "mem", and how many there are.
// A function that returns a string takes where to write it and how many bytes fit, and returns how many it wrote.
import * as Interop from "./interop.mjs";

// The test runner calls this with the track's WasmRunner, which reads the program's memory.
export default (runner) => ({
  // Moves the character one cell forward.
  // (import "maze" "move" (func $move))
  move() {
    Interop.exec("move");
  },

  // Turns the character 90 degrees to its left.
  // (import "maze" "turn_left" (func $turn_left))
  turn_left() {
    Interop.exec("turn_left");
  },

  // Turns the character 90 degrees to its right.
  // (import "maze" "turn_right" (func $turn_right))
  turn_right() {
    Interop.exec("turn_right");
  },

  // Says whether the cell ahead of the character is free.
  // (import "maze" "can_move" (func $can_move (result i32)))
  can_move() {
    return Interop.exec("can_move") === "true" ? 1 : 0;
  },

  // Says whether the cell to the character's left is free.
  // (import "maze" "can_turn_left" (func $can_turn_left (result i32)))
  can_turn_left() {
    return Interop.exec("can_turn_left") === "true" ? 1 : 0;
  },

  // Says whether the cell to the character's right is free.
  // (import "maze" "can_turn_right" (func $can_turn_right (result i32)))
  can_turn_right() {
    return Interop.exec("can_turn_right") === "true" ? 1 : 0;
  },
});
