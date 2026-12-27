// One run of the student's code against one scenario. The engine and the
// browser host both drive a world through this, so they record and judge a run
// in the same way.

import { seededHost, seedFrom } from "./random";
import type { CallEvent, Features, LineEvent, RunEnd, RunError, RunEvent, RunResult, ScenarioResult, TaskConfig, TaskResult } from "./result";
import { fail, type Outcome, type Rules, type Scenario, type Value, type World } from "./world";

export const MAX_CALLS = 2000;

export interface Reply {
  status: "ok" | "error" | "done";
  value: string;
}

export class Session {
  readonly initial: unknown;
  private readonly rules: Rules;
  private readonly events: RunEvent[] = [];
  private calls = 0;
  private over = false;
  // The last line seen at each depth, which is the line that made the changes
  // reported with the next line at that depth.
  private readonly lastLines: LineEvent[] = [];

  constructor(
    private readonly world: World,
    private readonly scenario: Scenario<any, any>,
    private readonly offered: string[]
  ) {
    this.rules = world.create(scenario.setup, seededHost(scenario.seed ?? seedFrom(scenario.slug)));
    this.initial = this.rules.initial();
  }

  call(name: string, line: number, rawArgs: string[]): Reply {
    if (this.over) return { status: "error", value: "run_over" };

    const outcome = this.outcome(name, rawArgs);
    this.calls += 1;
    const result = outcome.result === undefined ? "" : String(outcome.result);
    const event: CallEvent = { type: "call", line, name };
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
  record(type: string, line: number | null, data: Record<string, unknown>): void {
    const position = typeof data.line === "number" ? data.line : line;
    switch (type) {
      case "line":
        if (position) this.recordLine(position, Number(data.depth ?? 0), data.variables as Record<string, string> | undefined);
        break;
      // A runner that sees what a call's last line changed sends it on its own, because no later line of that call can carry it.
      case "variables":
        if (data.variables) this.changed(Number(data.depth ?? 0), data.variables as Record<string, string>);
        break;
      // The events below come from a runner that sends fields. It says which line made each change, and sends no depth.
      case "line_started":
        if (position) this.events.push({ type: "line", line: position, depth: 0 });
        break;
      case "variable_changed":
        for (let index = this.events.length - 1; index >= 0; index--) {
          const event = this.events[index];
          if (event.type !== "line" || event.line !== position) continue;
          event.variables = { ...event.variables, [String(data.name)]: String(data.value) };
          break;
        }
        break;
      case "error_frame": {
        const last = this.events[this.events.length - 1];
        if (last && last.type === "error") last.error.stack = [...(last.error.stack ?? []), data as { line: number; file?: string; function?: string }];
        break;
      }
      case "stdout":
        this.events.push({ type: "stdout", text: String(data.text ?? ""), ...(position ? { line: position } : {}) });
        break;
      case "error": {
        const start = typeof data.start_line === "number" ? data.start_line : line;
        this.events.push({ type: "error", error: { ...(data as unknown as RunError), start_line: start || null } });
        break;
      }
      case "lines_stopped":
        this.events.push({ type: "lines_stopped", line: position ?? 0 });
        break;
    }
  }

  // Adds variables to the last line at a depth, for a host that sees a change
  // before the next line starts.
  changed(depth: number, variables: Record<string, string>): void {
    const maker = this.lastLines[depth];
    if (maker) maker.variables = { ...maker.variables, ...variables };
  }

  finish(end: RunEnd): ScenarioResult {
    if (end.stdout && !this.events.some((event) => event.type === "stdout")) {
      this.events.push({ type: "stdout", text: end.stdout });
    }

    const result: ScenarioResult = {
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
      result.message = `Your code ran for more than ${end.timeoutSeconds ?? 10} seconds, so it was stopped.`;
      // A runner words a timeout in its own way, so the wording is replaced here.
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
  private recordLine(line: number, depth: number, variables?: Record<string, string>): void {
    this.lastLines.length = Math.min(this.lastLines.length, depth + 1);
    const event: LineEvent = { type: "line", line, depth };
    const maker = this.lastLines[depth];
    if (variables && maker) maker.variables = { ...maker.variables, ...variables };
    else if (variables) event.variables = variables;
    this.lastLines[depth] = event;
    this.events.push(event);
  }

  private timeout(message: string): RunError {
    for (const event of this.events) {
      if (event.type === "error" && event.error.kind === "timeout") {
        event.error.message = message;
        return event.error;
      }
    }
    const error: RunError = { kind: "timeout", message, start_line: null };
    this.events.push({ type: "error", error });
    return error;
  }

  private lastCall(): CallEvent | undefined {
    for (let index = this.events.length - 1; index >= 0; index--) {
      const event = this.events[index];
      if (event.type === "call") return event;
    }
    return undefined;
  }

  private outcome(name: string, rawArgs: string[]): Outcome {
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
    const args: Value[] = rawArgs.map((raw, index) => {
      const type = spec.args[index].type;
      if (type === "number") return Number(raw);
      if (type === "boolean") return raw === "true";
      return raw;
    });
    return this.rules.call(name, args);
  }
}

export function startSession(world: World, scenarioSlug: string, offered: string[]): Session {
  const scenario = world.scenarios.find((candidate) => candidate.slug === scenarioSlug);
  if (!scenario) throw new Error(`The ${world.slug} world has no scenario called ${scenarioSlug}.`);
  return new Session(world, scenario, offered);
}

export interface RunInfo {
  world: string;
  project: string;
  language: string;
  features: Features;
  tasks: TaskConfig[];
}

// Puts the scenarios' results together into the result of the whole run.
export function summarise(info: RunInfo, scenarios: ScenarioResult[]): RunResult {
  const statusOf = (slugs: string[]) => {
    const statuses = scenarios.filter((scenario) => slugs.indexOf(scenario.slug) !== -1).map((scenario) => scenario.status);
    if (statuses.indexOf("error") !== -1) return "error";
    return statuses.indexOf("fail") !== -1 || statuses.length < slugs.length ? "fail" : "pass";
  };
  const tasks: TaskResult[] = info.tasks.map((task) => ({
    slug: task.slug,
    name: task.name,
    bonus: Boolean(task.bonus),
    status: statusOf(task.scenarios),
    scenarios: task.scenarios
  }));
  const required = tasks.filter((task) => !task.bonus).map((task) => task.status);
  const status = required.indexOf("error") !== -1 ? "error" : required.indexOf("fail") !== -1 ? "fail" : "pass";

  return { world: info.world, project: info.project, language: info.language, features: info.features, status, tasks, scenarios };
}
