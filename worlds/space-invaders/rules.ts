import { fail, type FunctionSpec, type Outcome, type Rules, type Value } from "../../core/world";

export const LAST_POSITION = 10;

export interface SpaceInvadersSetup {
  // One row of 11 columns per row of aliens, top row first. 0 is an empty column.
  aliens: number[][];
  position: number;
  // When true, shooting twice without moving in between is an error.
  overheats?: boolean;
}

export const functions: FunctionSpec[] = [
  { name: "move_left", args: [], returns: null, description: "Moves the laser cannon one position to the left." },
  { name: "move_right", args: [], returns: null, description: "Moves the laser cannon one position to the right." },
  { name: "shoot", args: [], returns: null, description: "Fires the laser upwards." },
  { name: "is_alien_above", args: [], returns: "boolean", description: "Says whether an alien is above the laser cannon." }
];

export class SpaceInvaders implements Rules {
  private readonly aliens: number[][];
  private position: number;
  private readonly overheats: boolean;
  private justShot = false;

  constructor(setup: SpaceInvadersSetup) {
    this.aliens = setup.aliens.map((row) => row.slice());
    this.position = setup.position;
    this.overheats = Boolean(setup.overheats);
  }

  initial(): { aliens: number[][]; position: number } {
    return { aliens: this.aliens.map((row) => row.slice()), position: this.position };
  }

  call(name: string, _args: Value[]): Outcome {
    switch (name) {
      case "move_left":
        return this.move(-1);
      case "move_right":
        return this.move(1);
      case "shoot":
        return this.shoot();
      case "is_alien_above":
        return { result: this.targetRow() >= 0 };
      default:
        return fail("unknown_function", `Space Invaders has no function called ${name}.`);
    }
  }

  allShot(): boolean {
    return this.aliens.every((row) => row.every((alien) => alien === 0));
  }

  private move(by: number): Outcome {
    const position = this.position + by;
    if (position < 0 || position > LAST_POSITION) {
      return fail("moved_off_edge", "Oh no, you tried to move off the edge!");
    }
    this.position = position;
    this.justShot = false;
    return { events: [{ type: "moved", position }] };
  }

  private shoot(): Outcome {
    if (this.overheats && this.justShot) {
      return fail(
        "laser_overheated",
        "Oh no! Your laser cannon overheated from shooting too fast! You need to move before you can shoot a second time."
      );
    }
    this.justShot = true;

    const row = this.targetRow();
    if (row < 0) {
      return fail("missed_shot", "Oh no, you missed. Wasting ammo is not allowed!", [
        { type: "shot", position: this.position, hit: false }
      ]);
    }
    this.aliens[row][this.position] = 0;
    return { events: [{ type: "shot", position: this.position, hit: true, row }], done: this.allShot() };
  }

  // A shot hits the lowest alien in the laser's column.
  private targetRow(): number {
    for (let row = this.aliens.length - 1; row >= 0; row--) {
      if (this.aliens[row][this.position] !== 0) return row;
    }
    return -1;
  }
}
