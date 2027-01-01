// core/result.ts
var NO_FEATURES = { tests: [], programs: [] };

// core/world.ts
function fail(code, message, events) {
  return { error: { code, message }, events };
}

// worlds/maze/rules.ts
var WALL = 1;
var START = 2;
var TARGET = 3;
var FIRE = 4;
var POOP = 5;
var functions = [
  { name: "move", args: [], returns: null, description: "Moves the character one cell forward." },
  { name: "turn_left", args: [], returns: null, description: "Turns the character 90 degrees to its left." },
  { name: "turn_right", args: [], returns: null, description: "Turns the character 90 degrees to its right." },
  { name: "can_move", args: [], returns: "boolean", description: "Says whether the cell ahead of the character is free." },
  { name: "can_turn_left", args: [], returns: "boolean", description: "Says whether the cell to the character's left is free." },
  { name: "can_turn_right", args: [], returns: "boolean", description: "Says whether the cell to the character's right is free." }
];
var DIRECTIONS = ["up", "right", "down", "left"];
var STEPS = { up: [-1, 0], right: [0, 1], down: [1, 0], left: [0, -1] };
var BLOCKERS = {
  [WALL]: ["hit_wall", "Ouch - you walked into a wall!"],
  [FIRE]: ["walked_into_fire", "Ouch! You walked into the fire!"],
  [POOP]: ["walked_into_poop", "Ewww! You walked into the poop! 💩💩💩"]
};
var Maze = class {
  grid;
  row;
  col;
  direction;
  constructor(setup) {
    this.grid = setup.grid;
    this.row = setup.row;
    this.col = setup.col;
    this.direction = setup.direction;
  }
  initial() {
    return { grid: this.grid, row: this.row, col: this.col, direction: this.direction };
  }
  call(name, _args) {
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
  atTarget() {
    return this.grid[this.row][this.col] === TARGET;
  }
  move() {
    const blocker = this.blocker(this.direction);
    if (blocker) return fail(blocker[0], blocker[1], [{ type: "bumped", direction: this.direction }]);
    this.row += STEPS[this.direction][0];
    this.col += STEPS[this.direction][1];
    return { events: [{ type: "moved", row: this.row, col: this.col }], done: this.atTarget() };
  }
  turn(by, degrees) {
    this.direction = this.rotated(by);
    return { events: [{ type: "turned", degrees, direction: this.direction }] };
  }
  // What stops the character from moving one cell in a direction, if anything.
  blocker(direction) {
    const row = this.row + STEPS[direction][0];
    const col = this.col + STEPS[direction][1];
    if (row < 0 || col < 0 || row >= this.grid.length || col >= this.grid[0].length) {
      return ["fell_off_edge", "Oh no - you tried to fall off the edge of the maze!"];
    }
    return BLOCKERS[this.grid[row][col]] || null;
  }
  rotated(by) {
    return DIRECTIONS[(DIRECTIONS.indexOf(this.direction) + by) % 4];
  }
};

// worlds/maze/scenarios/checks.ts
var reachedTheTarget = (maze) => maze.atTarget() ? { passed: true, message: "You reached the end of the maze." } : { passed: false, message: "You didn't reach the end of the maze." };

// worlds/maze/scenarios/index.ts
var firstMaze = {
  slug: "first-maze",
  name: "The first maze",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [2, 1, 0, 0, 0, 1, 0],
      [0, 1, 0, 1, 0, 1, 1],
      [0, 0, 0, 1, 0, 0, 0],
      [0, 1, 1, 1, 0, 1, 1],
      [0, 0, 1, 0, 0, 1, 0],
      [1, 1, 1, 1, 0, 1, 1],
      [0, 0, 0, 0, 0, 0, 3]
    ],
    row: 0,
    col: 0,
    direction: "down"
  },
  checks: [reachedTheTarget]
};
var straightDown = {
  slug: "straight-down",
  name: "Straight down",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [1, 1, 1, 1, 2, 1, 1],
      [1, 1, 1, 1, 0, 1, 1],
      [1, 1, 1, 1, 0, 1, 1],
      [1, 1, 1, 1, 0, 1, 1],
      [1, 1, 1, 1, 0, 1, 1],
      [1, 1, 1, 1, 0, 1, 1],
      [1, 1, 1, 1, 3, 1, 1]
    ],
    row: 0,
    col: 4,
    direction: "down"
  },
  checks: [reachedTheTarget]
};
var leftTurn = {
  slug: "left-turn",
  name: "A left turn",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [2, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 0, 0, 0, 0, 0, 0, 0, 3],
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1]
    ],
    row: 0,
    col: 0,
    direction: "down"
  },
  checks: [reachedTheTarget]
};
var rightTurn = {
  slug: "right-turn",
  name: "A right turn",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [1, 1, 1, 1, 1, 1, 1, 1, 2],
      [1, 1, 1, 1, 1, 1, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 0],
      [3, 0, 0, 0, 0, 0, 0, 0, 0],
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1, 1, 1, 1, 1]
    ],
    row: 0,
    col: 8,
    direction: "down"
  },
  checks: [reachedTheTarget]
};
var forks = {
  slug: "forks",
  name: "Forks and fire",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [2, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0, 0, 0, 0, 3],
      [0, 1, 1, 1, 0, 1, 1, 1, 1],
      [0, 1, 1, 1, 0, 1, 1, 1, 1],
      [0, 0, 0, 0, 0, 1, 1, 1, 1],
      [1, 4, 1, 1, 4, 1, 1, 1, 1],
      [1, 4, 4, 4, 4, 1, 1, 1, 1],
      [1, 1, 1, 1, 4, 1, 1, 1, 1]
    ],
    row: 0,
    col: 0,
    direction: "down"
  },
  checks: [reachedTheTarget]
};
var deadEnds = {
  slug: "dead-ends",
  name: "Dead ends",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [1, 1, 1, 2, 1, 1, 1, 1, 1],
      [1, 1, 1, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 0, 1, 1, 1, 1, 1],
      [1, 4, 4, 0, 1, 1, 0, 1, 1],
      [1, 4, 1, 0, 1, 1, 0, 1, 1],
      [1, 4, 4, 0, 0, 0, 0, 0, 1],
      [1, 1, 1, 0, 1, 1, 1, 1, 1],
      [3, 0, 0, 0, 1, 1, 1, 1, 1],
      [1, 1, 1, 0, 1, 1, 1, 1, 1]
    ],
    row: 0,
    col: 3,
    direction: "down"
  },
  checks: [reachedTheTarget]
};
var winding = {
  slug: "winding",
  name: "A winding maze",
  description: "Reach the green cell.",
  setup: {
    grid: [
      [2, 1, 1, 1, 1, 1, 1, 1, 1],
      [0, 1, 1, 0, 0, 1, 1, 1, 1],
      [0, 1, 1, 1, 0, 0, 0, 0, 1],
      [0, 1, 1, 0, 0, 1, 0, 1, 1],
      [0, 1, 1, 1, 0, 1, 0, 1, 1],
      [0, 0, 0, 0, 0, 1, 0, 0, 1],
      [1, 4, 1, 1, 0, 1, 1, 0, 1],
      [1, 4, 4, 4, 0, 1, 0, 0, 1],
      [1, 1, 1, 1, 3, 1, 1, 1, 1]
    ],
    row: 0,
    col: 0,
    direction: "down"
  },
  checks: [reachedTheTarget]
};
var scenarios = [firstMaze, straightDown, leftTurn, rightTurn, forks, deadEnds, winding];

// worlds/maze/index.ts
var world = {
  slug: "maze",
  title: "Maze",
  blurb: "Guide a character through a maze, one step at a time.",
  functions,
  create: (setup) => new Maze(setup),
  scenarios
};

// worlds/space-invaders/rules.ts
var LAST_POSITION = 10;
var functions2 = [
  { name: "move_left", args: [], returns: null, description: "Moves the laser cannon one position to the left." },
  { name: "move_right", args: [], returns: null, description: "Moves the laser cannon one position to the right." },
  { name: "shoot", args: [], returns: null, description: "Fires the laser upwards." },
  { name: "is_alien_above", args: [], returns: "boolean", description: "Says whether an alien is above the laser cannon." }
];
var SpaceInvaders = class {
  aliens;
  position;
  overheats;
  justShot = false;
  constructor(setup) {
    this.aliens = setup.aliens.map((row) => row.slice());
    this.position = setup.position;
    this.overheats = Boolean(setup.overheats);
  }
  initial() {
    return { aliens: this.aliens.map((row) => row.slice()), position: this.position };
  }
  call(name, _args) {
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
  allShot() {
    return this.aliens.every((row) => row.every((alien) => alien === 0));
  }
  move(by) {
    const position = this.position + by;
    if (position < 0 || position > LAST_POSITION) {
      return fail("moved_off_edge", "Oh no, you tried to move off the edge!");
    }
    this.position = position;
    this.justShot = false;
    return { events: [{ type: "moved", position }] };
  }
  shoot() {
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
  targetRow() {
    for (let row = this.aliens.length - 1; row >= 0; row--) {
      if (this.aliens[row][this.position] !== 0) return row;
    }
    return -1;
  }
};

// worlds/space-invaders/scenarios/checks.ts
var shotEveryAlien = (game) => game.allShot() ? { passed: true, message: "You shot down all the aliens." } : { passed: false, message: "You didn't shoot down all the aliens." };

// worlds/space-invaders/scenarios/index.ts
var oneRow = {
  slug: "one-row",
  name: "One row",
  description: "Shoot down all four aliens.",
  setup: {
    aliens: [
      [0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0]
    ],
    position: 0,
    overheats: true
  },
  checks: [shotEveryAlien]
};
var twoRows = {
  slug: "two-rows",
  name: "Two rows",
  description: "Shoot down every alien.",
  setup: {
    aliens: [
      [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0],
      [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0]
    ],
    position: 0
  },
  checks: [shotEveryAlien]
};
var sparse = {
  slug: "sparse",
  name: "A sparse fleet",
  description: "Shoot down every alien.",
  setup: {
    aliens: [
      [0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      [0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0]
    ],
    position: 0
  },
  checks: [shotEveryAlien]
};
var crowded = {
  slug: "crowded",
  name: "A crowded fleet",
  description: "Shoot down every alien.",
  setup: {
    aliens: [
      [1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0],
      [0, 1, 0, 1, 0, 0, 1, 0, 0, 0, 0]
    ],
    position: 0
  },
  checks: [shotEveryAlien]
};
var lateStart = {
  slug: "late-start",
  name: "A late start",
  description: "Shoot down every alien.",
  setup: {
    aliens: [
      [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0],
      [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0]
    ],
    position: 0
  },
  checks: [shotEveryAlien]
};
var zigzag = {
  slug: "zigzag",
  name: "A zigzag",
  description: "Shoot down every alien.",
  setup: {
    aliens: [
      [0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0],
      [1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0]
    ],
    position: 0
  },
  checks: [shotEveryAlien]
};
var stacks = {
  slug: "stacks",
  name: "Stacked aliens",
  description: "Shoot down every alien.",
  setup: {
    aliens: [
      [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      [1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0],
      [0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0]
    ],
    position: 0
  },
  checks: [shotEveryAlien]
};
var scenarios2 = [oneRow, twoRows, sparse, crowded, lateStart, zigzag, stacks];

// worlds/space-invaders/index.ts
var world2 = {
  slug: "space-invaders",
  title: "Space Invaders",
  blurb: "Move a laser cannon and shoot down the aliens above it.",
  functions: functions2,
  create: (setup) => new SpaceInvaders(setup),
  scenarios: scenarios2
};

// worlds/index.ts
var worlds = {
  [world.slug]: world,
  [world2.slug]: world2
};

// worlds/maze/animator.ts
var ROTATIONS = { up: 0, right: 90, down: 180, left: 270 };
var OFFSETS = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
var CELLS = { [WALL]: "wall", [START]: "begin", [TARGET]: "target", [FIRE]: "fire", [POOP]: "poop" };
var createAnimator = (stage, initial) => {
  const rows = initial.grid.length;
  const cols = initial.grid[0].length;
  stage.classList.add("world-maze");
  stage.style.setProperty("--rows", String(rows));
  stage.style.setProperty("--cols", String(cols));
  const cells = document.createElement("div");
  cells.className = "cells";
  for (const row of initial.grid) {
    for (const value of row) {
      const cell = document.createElement("div");
      cell.className = `cell ${CELLS[value] || ""}`;
      cells.append(cell);
    }
  }
  const left2 = (col) => `${(col + 0.5) * 100 / cols}%`;
  const top2 = (row) => `${(row + 0.5) * 100 / rows}%`;
  const character = document.createElement("div");
  character.className = "character";
  let rotation = ROTATIONS[initial.direction];
  character.style.left = left2(initial.col);
  character.style.top = top2(initial.row);
  character.style.rotate = `${rotation}deg`;
  stage.append(cells, character);
  const draw = {
    moved(event) {
      const keyframes = { left: left2(event.col), top: top2(event.row) };
      return { duration: 200, animations: [{ target: character, keyframes, duration: 200 }] };
    },
    turned(event) {
      rotation += event.degrees;
      return { duration: 150, animations: [{ target: character, keyframes: { rotate: `${rotation}deg` }, duration: 150 }] };
    },
    bumped(event) {
      const [x, y] = OFFSETS[event.direction];
      const nudge = `${x * 35}% ${y * 35}%`;
      return {
        duration: 450,
        animations: [
          { target: character, keyframes: [{ translate: "0 0" }, { translate: nudge }, { translate: "0 0" }], duration: 300 },
          { target: character, keyframes: { backgroundColor: "#ff9aa5", borderColor: "#d43b4f" }, duration: 150, at: 100 }
        ]
      };
    }
  };
  return {
    step(call) {
      const event = (call.events || [])[0];
      return event ? draw[event.type](event) : null;
    }
  };
};

// worlds/space-invaders/animator.ts
var FIRST_COLUMN = 12;
var COLUMN_WIDTH = 7.5;
var FIRST_ROW = 10;
var ROW_HEIGHT = 11;
var PARTS = [
  ["tl", -10, -10, -180],
  ["tr", 10, -10, 180],
  ["bl", -10, 10, -180],
  ["br", 10, 10, 180]
];
var left = (position) => `${FIRST_COLUMN + position * COLUMN_WIDTH}%`;
var top = (row) => `${FIRST_ROW + row * ROW_HEIGHT}%`;
function element(className, parent) {
  const created = document.createElement("div");
  created.className = className;
  parent.append(created);
  return created;
}
var createAnimator2 = (stage, initial) => {
  stage.classList.add("world-space-invaders");
  const aliens = initial.aliens.map(
    (row, rowIndex) => row.map((type, col) => {
      if (type === 0) return null;
      const alien = element("alien", stage);
      alien.style.left = left(col);
      alien.style.top = top(rowIndex);
      return PARTS.map(([name]) => element(name, alien));
    })
  );
  const laser = element("laser", stage);
  laser.style.left = left(initial.position);
  const draw = {
    moved(event) {
      const keyframes = { left: left(event.position) };
      return { duration: 100, animations: [{ target: laser, keyframes, duration: 100 }] };
    },
    shot(event) {
      const position = event.position;
      const row = event.hit ? event.row : 0;
      const shot = element("shot", stage);
      shot.style.left = left(position);
      const flight = 1e3 + (3 - row) * 150;
      const animations = [
        { target: shot, keyframes: { opacity: 1 }, duration: 1 },
        { target: shot, keyframes: { top: event.hit ? top(row) : "-10%" }, duration: flight, easing: "linear" },
        { target: shot, keyframes: { opacity: 0 }, duration: 1, at: flight }
      ];
      if (!event.hit) return { duration: flight, animations };
      aliens[row][position].forEach((part, index) => {
        const [, x, y, rotate] = PARTS[index];
        const keyframes = { translate: `${x}px ${y}px`, rotate: `${rotate}deg`, opacity: 0 };
        animations.push({ target: part, keyframes, duration: 300, at: flight });
      });
      return { duration: 300, animations };
    }
  };
  return {
    step(call) {
      const event = (call.events || [])[0];
      return event ? draw[event.type](event) : null;
    }
  };
};

// worlds/animators.ts
var animators = {
  maze: createAnimator,
  "space-invaders": createAnimator2
};

// core/random.ts
function seededHost(seed) {
  let state = seed >>> 0;
  return {
    random() {
      state = state + 1831565813 >>> 0;
      let mixed = state;
      mixed = Math.imul(mixed ^ mixed >>> 15, mixed | 1);
      mixed ^= mixed + Math.imul(mixed ^ mixed >>> 7, mixed | 61);
      return ((mixed ^ mixed >>> 14) >>> 0) / 4294967296;
    }
  };
}
function seedFrom(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
  }
  return hash >>> 0;
}

// core/session.ts
var MAX_CALLS = 2e3;
var Session = class {
  constructor(world3, scenario, offered) {
    this.world = world3;
    this.scenario = scenario;
    this.offered = offered;
    this.rules = world3.create(scenario.setup, seededHost(scenario.seed ?? seedFrom(scenario.slug)));
    this.initial = this.rules.initial();
  }
  world;
  scenario;
  offered;
  initial;
  rules;
  lines = [];
  // The run of a line that is going on now.
  current = null;
  // True while a test runner is reporting each line as it starts.
  traced = false;
  calls = 0;
  over = false;
  // The text of each stdout event the runner sent.
  printed = [];
  failedCall = null;
  // Every error a test runner reported, in order.
  errors = [];
  // For the earlier form of a runner's events: the last line seen at each depth.
  earlierLines = [];
  call(name, line, rawArgs) {
    if (this.over) return { status: "error", value: "run_over" };
    const { outcome, args } = this.outcome(name, rawArgs);
    this.calls += 1;
    const event = { type: "call", name };
    if (args.length > 0) event.args = args;
    if (outcome.result !== void 0) event.result = outcome.result;
    if (outcome.events && outcome.events.length > 0) event.events = outcome.events;
    if (outcome.done) event.done = true;
    const entry = this.traced ? this.entryFor(line || null) : this.startEntry(line || null);
    entry.events.push(event);
    if (outcome.error) {
      this.over = true;
      this.failedCall = { kind: "world", message: outcome.error.message, start_line: line || null };
      entry.events.push({ type: "error", error: this.failedCall });
      return { status: "error", value: outcome.error.code };
    }
    if (outcome.done) {
      this.over = true;
      return { status: "done", value: "" };
    }
    return { status: "ok", value: outcome.result === void 0 ? "" : String(outcome.result) };
  }
  // A line is about to run.
  lineStarted(line) {
    this.traced = true;
    this.startEntry(line);
  }
  // A line set a variable. When the line isn't the one running now, it is one
  // that called a function and has carried on, so it gets a new entry.
  variableChanged(line, name, value) {
    this.entryFor(line).events.push({ type: "variable_changed", name, value });
  }
  stdoutWritten(line, text) {
    this.printed.push(text);
    this.entryFor(line).events.push({ type: "stdout", text });
  }
  // A syntax or compile error stops the program before any of it runs, so it stays out of the list.
  errorRaised(error) {
    this.errors.push(error);
    if (error.kind !== "syntax" && error.kind !== "compile") this.entryFor(error.start_line).events.push({ type: "error", error });
  }
  // Adds one place to the stack of the last error, innermost first.
  errorFrameAdded(frame) {
    const error = this.errors[this.errors.length - 1];
    if (error) error.stack = [...error.stack ?? [], frame];
  }
  linesStopped(line) {
    this.entryFor(line).events.push({ type: "lines_stopped" });
    this.traced = false;
  }
  // Records an event that a test runner sent down the pipe. line is 0 when the event has none.
  record(type, line, data) {
    switch (type) {
      case "line_started":
        if (line) this.lineStarted(line);
        break;
      case "variable_changed":
        if (line) this.variableChanged(line, String(data.name), String(data.value));
        break;
      case "stdout_written":
        this.stdoutWritten(line || null, String(data.text ?? ""));
        break;
      case "error_raised":
        this.errorRaised({ ...data, start_line: typeof data.start_line === "number" ? data.start_line : null });
        break;
      case "error_frame_added":
        this.errorFrameAdded(data);
        break;
      case "lines_stopped":
        this.linesStopped(line || null);
        break;
      default:
        this.recordEarlier(type, typeof data.line === "number" ? data.line : line, data);
    }
  }
  finish(end) {
    const uncovered = uncoveredOutput(end.stdout ?? "", this.printed);
    if (uncovered) this.stdoutWritten(null, uncovered);
    const result = {
      slug: this.scenario.slug,
      name: this.scenario.name,
      description: this.scenario.description,
      status: "pass",
      message: "",
      initial: this.initial,
      lines_executed: this.lines,
      exit_code: end.exitCode
    };
    if (end.stderr) result.stderr = end.stderr;
    const reported = this.errors[0];
    if (this.failedCall) {
      result.status = "fail";
      result.message = this.failedCall.message;
      result.error = this.failedCall;
    } else if (end.timedOut) {
      result.status = "error";
      result.timed_out = true;
      result.message = `Your code ran for more than ${end.timeoutSeconds ?? 10} seconds, so it was stopped.`;
      result.error = this.timeout(result.message);
    } else if (end.exitCode !== 0) {
      result.status = "error";
      result.message = "Your code stopped with an error.";
      if (reported) {
        result.error = reported;
        if (reported.kind === "syntax") result.message = "Your code has a syntax error.";
        if (reported.kind === "compile") result.message = "Your code didn't build.";
      } else if (end.guessedLine) {
        result.line = end.guessedLine;
      }
    } else {
      for (const check of this.scenario.checks) {
        const checked = check(this.rules);
        result.message = checked.message;
        if (!checked.passed) {
          result.status = "fail";
          break;
        }
      }
    }
    if (result.error && result.error.start_line) result.line = result.error.start_line;
    return result;
  }
  // An event joins the entry for the line that is running. An event from
  // another line starts a new entry for that line.
  entryFor(line) {
    if (this.current && (line === null || this.current.line === line)) return this.current;
    return this.startEntry(line);
  }
  startEntry(line) {
    this.current = { line, events: [] };
    this.lines.push(this.current);
    return this.current;
  }
  // A runner sends a timeout with no message, because the words are the same for every language.
  timeout(message) {
    let error = this.errors.find((candidate) => candidate.kind === "timeout");
    if (!error) {
      error = { kind: "timeout", message, start_line: null };
      this.errorRaised(error);
    }
    error.message = message;
    return error;
  }
  // The runners first sent each event as a JSON object, with a depth on each
  // line and each change on the line after the one that made it. This turns
  // that form into the same record.
  recordEarlier(type, line, data) {
    const depth = Number(data.depth ?? 0);
    const variables = Object.entries(data.variables ?? {});
    switch (type) {
      case "line": {
        if (!line) break;
        this.earlierLines.length = Math.min(this.earlierLines.length, depth + 1);
        const maker = this.earlierLines[depth];
        if (maker !== void 0) for (const [name, value] of variables) this.variableChanged(maker, name, value);
        this.lineStarted(line);
        if (maker === void 0) for (const [name, value] of variables) this.variableChanged(line, name, value);
        this.earlierLines[depth] = line;
        break;
      }
      case "variables": {
        const maker = this.earlierLines[depth];
        if (maker !== void 0) for (const [name, value] of variables) this.variableChanged(maker, name, value);
        break;
      }
      case "stdout":
        this.stdoutWritten(line || null, String(data.text ?? ""));
        break;
      case "error": {
        const start = typeof data.start_line === "number" ? data.start_line : line;
        this.errorRaised({ ...data, start_line: start || null });
        break;
      }
    }
  }
  outcome(name, rawArgs) {
    if (this.calls >= MAX_CALLS) {
      return { outcome: fail("too_many_calls", `Your code made more than ${MAX_CALLS} calls, so the run was stopped.`), args: rawArgs };
    }
    const spec = this.world.functions.find((candidate) => candidate.name === name);
    if (!spec || this.offered.indexOf(name) === -1) {
      return { outcome: fail("unknown_function", `This project has no function called ${name}.`), args: rawArgs };
    }
    if (rawArgs.length !== spec.args.length) {
      return { outcome: fail("wrong_arguments", `${name} takes ${spec.args.length} arguments, and it was given ${rawArgs.length}.`), args: rawArgs };
    }
    const args = rawArgs.map((raw, index) => {
      const type = spec.args[index].type;
      if (type === "number") return Number(raw);
      if (type === "boolean") return raw === "true";
      return raw;
    });
    return { outcome: this.rules.call(name, args), args };
  }
};
function uncoveredOutput(stdout, printed) {
  let left2 = "";
  let from = 0;
  for (const text of printed) {
    if (!text) continue;
    const at = stdout.indexOf(text, from);
    if (at === -1) return stdout;
    left2 += stdout.slice(from, at);
    from = at + text.length;
  }
  return left2 + stdout.slice(from);
}
function startSession(world3, scenarioSlug, offered) {
  const scenario = world3.scenarios.find((candidate) => candidate.slug === scenarioSlug);
  if (!scenario) throw new Error(`The ${world3.slug} world has no scenario called ${scenarioSlug}.`);
  return new Session(world3, scenario, offered);
}
function summarise(info, scenarios3) {
  const statusOf = (slugs) => {
    const statuses = scenarios3.filter((scenario) => slugs.indexOf(scenario.slug) !== -1).map((scenario) => scenario.status);
    if (statuses.indexOf("error") !== -1) return "error";
    return statuses.indexOf("fail") !== -1 || statuses.length < slugs.length ? "fail" : "pass";
  };
  const tasks = info.tasks.map((task) => ({
    slug: task.slug,
    name: task.name,
    bonus: Boolean(task.bonus),
    status: statusOf(task.scenarios),
    scenarios: task.scenarios
  }));
  const required = tasks.filter((task) => !task.bonus).map((task) => task.status);
  const status = required.indexOf("error") !== -1 ? "error" : required.indexOf("fail") !== -1 ? "fail" : "pass";
  return { world: info.world, project: info.project, language: info.language, features: info.features, status, tasks, scenarios: scenarios3 };
}

// browser/host.ts
var TIMEOUT_SECONDS = 10;
var GRACE_SECONDS = 3;
var FEATURES = { tests: [], programs: ["stdout", "stdout_per_line", "structured_errors", "executed_lines"] };
async function runInBrowser(run) {
  const scenarios3 = [];
  for (const task of run.tasks) {
    for (const slug of task.scenarios) {
      scenarios3.push(await runScenario(run, slug));
    }
  }
  const info = { world: run.world.slug, project: run.project, language: run.language, features: FEATURES, tasks: run.tasks };
  return summarise(info, scenarios3);
}
function runScenario(run, scenario) {
  return new Promise((resolve) => {
    const worker = new Worker(run.workerUrl ?? "/worker.js");
    const finish = (result) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    const timer = setTimeout(() => {
      const session = startSession(run.world, scenario, run.functions);
      finish(session.finish({ exitCode: 1, timedOut: true, timeoutSeconds: TIMEOUT_SECONDS }));
    }, (TIMEOUT_SECONDS + GRACE_SECONDS) * 1e3);
    worker.onmessage = (event) => finish(event.data);
    worker.postMessage({ world: run.world.slug, scenario, functions: run.functions, code: run.code, timeoutSeconds: TIMEOUT_SECONDS });
  });
}
export {
  NO_FEATURES,
  animators,
  runInBrowser,
  worlds
};
