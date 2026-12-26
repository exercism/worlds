import { fail, type FunctionSpec, type Outcome, type Rules, type Value } from "../../core/world";

export type Direction = "up" | "right" | "down" | "left";

export const EMPTY = 0;
export const WALL = 1;
export const START = 2;
export const TARGET = 3;
export const FIRE = 4;
export const POOP = 5;

export interface MazeSetup {
  grid: number[][];
  row: number;
  col: number;
  direction: Direction;
}

export const functions: FunctionSpec[] = [
  { name: "move", args: [], returns: null, description: "Moves the character one cell forward." },
  { name: "turn_left", args: [], returns: null, description: "Turns the character 90 degrees to its left." },
  { name: "turn_right", args: [], returns: null, description: "Turns the character 90 degrees to its right." },
  { name: "can_move", args: [], returns: "boolean", description: "Says whether the cell ahead of the character is free." },
  { name: "can_turn_left", args: [], returns: "boolean", description: "Says whether the cell to the character's left is free." },
  { name: "can_turn_right", args: [], returns: "boolean", description: "Says whether the cell to the character's right is free." }
];

const DIRECTIONS: Direction[] = ["up", "right", "down", "left"];
const STEPS: Record<Direction, [number, number]> = { up: [-1, 0], right: [0, 1], down: [1, 0], left: [0, -1] };
const BLOCKERS: Record<number, [string, string]> = {
  [WALL]: ["hit_wall", "Ouch - you walked into a wall!"],
  [FIRE]: ["walked_into_fire", "Ouch! You walked into the fire!"],
  [POOP]: ["walked_into_poop", "Ewww! You walked into the poop! 💩💩💩"]
};

export class Maze implements Rules {
  readonly grid: number[][];
  row: number;
  col: number;
  direction: Direction;

  constructor(setup: MazeSetup) {
    this.grid = setup.grid;
    this.row = setup.row;
    this.col = setup.col;
    this.direction = setup.direction;
  }

  initial(): MazeSetup {
    return { grid: this.grid, row: this.row, col: this.col, direction: this.direction };
  }

  call(name: string, _args: Value[]): Outcome {
    switch (name) {
      case "move":
        return this.move();
      case "turn_left":
        return this.turn(3, -90);
      case "turn_right":
        return this.turn(1, 90);
      case "can_move":
        return { result: this.blocker(this.direction) === null };
      case "can_turn_left":
        return { result: this.blocker(this.rotated(3)) === null };
      case "can_turn_right":
        return { result: this.blocker(this.rotated(1)) === null };
      default:
        return fail("unknown_function", `The maze has no function called ${name}.`);
    }
  }

  atTarget(): boolean {
    return this.grid[this.row][this.col] === TARGET;
  }

  private move(): Outcome {
    const blocker = this.blocker(this.direction);
    if (blocker) return fail(blocker[0], blocker[1], [{ type: "bumped", direction: this.direction }]);

    this.row += STEPS[this.direction][0];
    this.col += STEPS[this.direction][1];
    return { events: [{ type: "moved", row: this.row, col: this.col }], done: this.atTarget() };
  }

  private turn(by: number, degrees: number): Outcome {
    this.direction = this.rotated(by);
    return { events: [{ type: "turned", degrees, direction: this.direction }] };
  }

  // What stops the character from moving one cell in a direction, if anything.
  private blocker(direction: Direction): [string, string] | null {
    const row = this.row + STEPS[direction][0];
    const col = this.col + STEPS[direction][1];
    if (row < 0 || col < 0 || row >= this.grid.length || col >= this.grid[0].length) {
      return ["fell_off_edge", "Oh no - you tried to fall off the edge of the maze!"];
    }
    return BLOCKERS[this.grid[row][col]] || null;
  }

  private rotated(by: number): Direction {
    return DIRECTIONS[(DIRECTIONS.indexOf(this.direction) + by) % 4];
  }
}
