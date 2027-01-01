// The functions a program can import from "space_invaders".
// Every number is an i32, and a boolean is an i32 that is 1 for true and 0 for false.
// A string a program passes is two numbers: where its bytes start in the memory exported as "mem", and how many there are.
// A function that returns a string takes where to write it and how many bytes fit, and returns how many it wrote.
import * as Interop from "./interop.mjs";

// The test runner calls this with the track's WasmRunner, which reads the program's memory.
export default (runner) => ({
  // Moves the laser cannon one position to the left.
  // (import "space_invaders" "move_left" (func $move_left))
  move_left() {
    Interop.exec("move_left");
  },

  // Moves the laser cannon one position to the right.
  // (import "space_invaders" "move_right" (func $move_right))
  move_right() {
    Interop.exec("move_right");
  },

  // Fires the laser upwards.
  // (import "space_invaders" "shoot" (func $shoot))
  shoot() {
    Interop.exec("shoot");
  },

  // Says whether an alien is above the laser cannon.
  // (import "space_invaders" "is_alien_above" (func $is_alien_above (result i32)))
  is_alien_above() {
    return Interop.exec("is_alien_above") === "true" ? 1 : 0;
  },
});
