// One run of the student's code against one scenario. The engine and the
// browser host both drive a world through this, so they record and judge a run
// in the same way.

import { seededHost, seedFrom } from "./random";
import type { RunEnd, RunResult, ScenarioResult, Step, TaskConfig, TaskResult } from "./result";
import { fail, type Outcome, type Rules, type Scenario, type Value, type World } from "./world";

export const MAX_CALLS = 2000;

export interface Reply {
  status: "ok" | "error" | "done";
  value: string;
}

export class Session {
  readonly initial: unknown;
  private readonly rules: Rules;
  private readonly steps: Step[] = [];
  private over = false;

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
    const result = outcome.result === undefined ? "" : String(outcome.result);
    const step: Step = { name, line };
    if (rawArgs.length > 0) step.args = rawArgs;
    if (result !== "") step.result = result;
    if (outcome.events && outcome.events.length > 0) step.events = outcome.events;
    if (outcome.error) step.error = outcome.error;
    if (outcome.done) step.done = true;
    this.steps.push(step);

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

  finish(end: RunEnd): ScenarioResult {
    const result: ScenarioResult = {
      slug: this.scenario.slug,
      name: this.scenario.name,
      description: this.scenario.description,
      status: "pass",
      message: "",
      initial: this.initial,
      steps: this.steps,
      exit_code: end.exitCode
    };
    if (end.stdout) result.stdout = end.stdout;
    if (end.stderr) result.stderr = end.stderr;

    const last = this.steps[this.steps.length - 1];
    if (last && last.error) {
      result.status = "fail";
      result.message = last.error.message;
      result.line = last.line;
      result.error = { kind: "world", line: last.line, message: last.error.message };
    } else if (end.timedOut) {
      result.status = "error";
      result.timed_out = true;
      result.message = `Your code ran for more than ${end.timeoutSeconds ?? 10} seconds, so it was stopped.`;
      if (end.stoppedLine) {
        result.line = end.stoppedLine;
        result.error = { kind: "timeout", line: end.stoppedLine, message: result.message };
      }
    } else if (end.exitCode !== 0) {
      result.status = "error";
      result.message = "Your code stopped with an error.";
      if (end.error && end.error.line > 0) {
        result.line = end.error.line;
        result.error = end.error;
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
    return result;
  }

  private outcome(name: string, rawArgs: string[]): Outcome {
    if (this.steps.length >= MAX_CALLS) {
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
  features: string[];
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

  return {
    version: 1,
    world: info.world,
    project: info.project,
    language: info.language,
    features: info.features,
    status,
    tasks,
    scenarios
  };
}
