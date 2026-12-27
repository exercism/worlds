var Bundle = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // engine-maze.ts
  var engine_maze_exports = {};
  __export(engine_maze_exports, {
    engine: () => engine
  });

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

  // core/world.ts
  function fail(code, message, events) {
    return { error: { code, message }, events };
  }

  // core/session.ts
  var MAX_CALLS = 2e3;
  var Session = class {
    constructor(world2, scenario, offered) {
      __publicField(this, "world", world2);
      __publicField(this, "scenario", scenario);
      __publicField(this, "offered", offered);
      __publicField(this, "initial");
      __publicField(this, "rules");
      __publicField(this, "events", []);
      __publicField(this, "calls", 0);
      __publicField(this, "over", false);
      // The last line seen at each depth, which is the line that made the changes
      // reported with the next line at that depth.
      __publicField(this, "lastLines", []);
      var _a;
      this.rules = world2.create(scenario.setup, seededHost((_a = scenario.seed) != null ? _a : seedFrom(scenario.slug)));
      this.initial = this.rules.initial();
    }
    call(name, line, rawArgs) {
      if (this.over) return { status: "error", value: "run_over" };
      const outcome = this.outcome(name, rawArgs);
      this.calls += 1;
      const result = outcome.result === void 0 ? "" : String(outcome.result);
      const event = { type: "call", line, name };
      if (rawArgs.length > 0) event.args = rawArgs;
      if (result !== "") event.result = result;
      if (outcome.events && outcome.events.length > 0) event.events = outcome.events;
      if (outcome.error) event.error = outcome.error;
      if (outcome.done) event.done = true;
      this.events.push(event);
      if (outcome.error) {
        this.over = true;
        return { status: "error", value: outcome.error.code };
      }
      if (outcome.done) {
        this.over = true;
        return { status: "done", value: "" };
      }
      return { status: "ok", value: result };
    }
    // Records something a test runner reported: a line, a print or an error.
    // line is the position a runner sent beside the data, for one that does.
    record(type, line, data) {
      var _a, _b, _c, _d;
      const position = typeof data.line === "number" ? data.line : line;
      switch (type) {
        case "line":
          if (position) this.recordLine(position, Number((_a = data.depth) != null ? _a : 0), data.variables);
          break;
        // A runner that sees what a call's last line changed sends it on its own, because no later line of that call can carry it.
        case "variables":
          if (data.variables) this.changed(Number((_b = data.depth) != null ? _b : 0), data.variables);
          break;
        // The events below come from a runner that sends fields. It says which line made each change, and sends no depth.
        case "line_started":
          if (position) this.events.push({ type: "line", line: position, depth: 0 });
          break;
        case "variable_changed":
          for (let index = this.events.length - 1; index >= 0; index--) {
            const event = this.events[index];
            if (event.type !== "line" || event.line !== position) continue;
            event.variables = __spreadProps(__spreadValues({}, event.variables), { [String(data.name)]: String(data.value) });
            break;
          }
          break;
        case "error_frame": {
          const last = this.events[this.events.length - 1];
          if (last && last.type === "error") last.error.stack = [...(_c = last.error.stack) != null ? _c : [], data];
          break;
        }
        case "stdout":
          this.events.push(__spreadValues({ type: "stdout", text: String((_d = data.text) != null ? _d : "") }, position ? { line: position } : {}));
          break;
        case "error": {
          const start = typeof data.start_line === "number" ? data.start_line : line;
          this.events.push({ type: "error", error: __spreadProps(__spreadValues({}, data), { start_line: start || null }) });
          break;
        }
        case "lines_stopped":
          this.events.push({ type: "lines_stopped", line: position != null ? position : 0 });
          break;
      }
    }
    // Adds variables to the last line at a depth, for a host that sees a change
    // before the next line starts.
    changed(depth, variables) {
      const maker = this.lastLines[depth];
      if (maker) maker.variables = __spreadValues(__spreadValues({}, maker.variables), variables);
    }
    finish(end) {
      var _a;
      if (end.stdout && !this.events.some((event) => event.type === "stdout")) {
        this.events.push({ type: "stdout", text: end.stdout });
      }
      const result = {
        slug: this.scenario.slug,
        name: this.scenario.name,
        description: this.scenario.description,
        status: "pass",
        message: "",
        initial: this.initial,
        events: this.events,
        exit_code: end.exitCode
      };
      if (end.stderr) result.stderr = end.stderr;
      const lastCall = this.lastCall();
      const reported = this.events.find((event) => event.type === "error");
      if (lastCall && lastCall.error) {
        result.status = "fail";
        result.message = lastCall.error.message;
        result.error = { kind: "world", message: lastCall.error.message, start_line: lastCall.line };
      } else if (end.timedOut) {
        result.status = "error";
        result.timed_out = true;
        result.message = `Your code ran for more than ${(_a = end.timeoutSeconds) != null ? _a : 10} seconds, so it was stopped.`;
        result.error = this.timeout(result.message);
      } else if (end.exitCode !== 0) {
        result.status = "error";
        result.message = "Your code stopped with an error.";
        if (reported && reported.type === "error") {
          result.error = reported.error;
          if (reported.error.kind === "syntax") result.message = "Your code has a syntax error.";
          if (reported.error.kind === "compile") result.message = "Your code didn't build.";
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
    // A runner reports a variable's change with the line after the one that made
    // it. The change is moved back, so each line holds what it changed.
    recordLine(line, depth, variables) {
      this.lastLines.length = Math.min(this.lastLines.length, depth + 1);
      const event = { type: "line", line, depth };
      const maker = this.lastLines[depth];
      if (variables && maker) maker.variables = __spreadValues(__spreadValues({}, maker.variables), variables);
      else if (variables) event.variables = variables;
      this.lastLines[depth] = event;
      this.events.push(event);
    }
    timeout(message) {
      for (const event of this.events) {
        if (event.type === "error" && event.error.kind === "timeout") {
          event.error.message = message;
          return event.error;
        }
      }
      const error = { kind: "timeout", message, start_line: null };
      this.events.push({ type: "error", error });
      return error;
    }
    lastCall() {
      for (let index = this.events.length - 1; index >= 0; index--) {
        const event = this.events[index];
        if (event.type === "call") return event;
      }
      return void 0;
    }
    outcome(name, rawArgs) {
      if (this.calls >= MAX_CALLS) {
        return fail("too_many_calls", `Your code made more than ${MAX_CALLS} calls, so the run was stopped.`);
      }
      const spec = this.world.functions.find((candidate) => candidate.name === name);
      if (!spec || this.offered.indexOf(name) === -1) {
        return fail("unknown_function", `This project has no function called ${name}.`);
      }
      if (rawArgs.length !== spec.args.length) {
        return fail("wrong_arguments", `${name} takes ${spec.args.length} arguments, and it was given ${rawArgs.length}.`);
      }
      const args = rawArgs.map((raw, index) => {
        const type = spec.args[index].type;
        if (type === "number") return Number(raw);
        if (type === "boolean") return raw === "true";
        return raw;
      });
      return this.rules.call(name, args);
    }
  };
  function startSession(world2, scenarioSlug, offered) {
    const scenario = world2.scenarios.find((candidate) => candidate.slug === scenarioSlug);
    if (!scenario) throw new Error(`The ${world2.slug} world has no scenario called ${scenarioSlug}.`);
    return new Session(world2, scenario, offered);
  }
  function summarise(info, scenarios2) {
    const statusOf = (slugs) => {
      const statuses = scenarios2.filter((scenario) => slugs.indexOf(scenario.slug) !== -1).map((scenario) => scenario.status);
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
    return { world: info.world, project: info.project, language: info.language, features: info.features, status, tasks, scenarios: scenarios2 };
  }

  // core/engine.ts
  function escape(field) {
    return field.replace(/\\/g, "\\\\").replace(/\t/g, "\\t").replace(/\n/g, "\\n").replace(/\r/g, "\\r");
  }
  function bind(world2) {
    let session = null;
    return {
      describe() {
        return JSON.stringify({
          slug: world2.slug,
          title: world2.title,
          blurb: world2.blurb,
          functions: world2.functions,
          scenarios: world2.scenarios.map((scenario) => ({
            slug: scenario.slug,
            name: scenario.name,
            description: scenario.description,
            initial: startSession(world2, scenario.slug, []).initial
          }))
        });
      },
      start(scenarioSlug, offered) {
        session = startSession(world2, scenarioSlug, JSON.parse(offered));
      },
      // Returns the line to send back to the student's program.
      call(name, line, args) {
        const reply = session.call(name, line, JSON.parse(args));
        return reply.status === "ok" ? `ok	${escape(reply.value)}` : reply.status === "done" ? "done" : `error	${reply.value}`;
      },
      // Records an event from a test runner. line is 0 when the runner sent none beside the data.
      record(type, line, data) {
        session.record(type, line || null, JSON.parse(data));
      },
      finish(end) {
        return JSON.stringify(session.finish(JSON.parse(end)));
      },
      summarise(info, scenarios2) {
        return JSON.stringify(summarise(JSON.parse(info), JSON.parse(scenarios2)));
      }
    };
  }

  // worlds/maze/rules.ts
  var WALL = 1;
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
    constructor(setup) {
      __publicField(this, "grid");
      __publicField(this, "row");
      __publicField(this, "col");
      __publicField(this, "direction");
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

  // engine-maze.ts
  var engine = bind(world);
  return __toCommonJS(engine_maze_exports);
})();
