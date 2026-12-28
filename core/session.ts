// One run of the student's code against one scenario. The engine and the
// browser host both drive a world through this, so they record and judge a run
// in the same way.

import { seededHost, seedFrom } from "./random";
import type { CallEvent, Features, LineExecuted, RunEnd, RunError, RunResult, ScenarioResult, TaskConfig, TaskResult } from "./result";
import { fail, type Outcome, type Rules, type Scenario, type Value, type World } from "./world";

export const MAX_CALLS = 2000;

export interface Reply {
  status: "ok" | "error" | "done";
  value: string;
}

export class Session {
  readonly initial: unknown;
  private readonly rules: Rules;
  private readonly lines: LineExecuted[] = [];
  // The run of a line that is going on now.
  private current: LineExecuted | null = null;
  // True while a test runner is reporting each line as it starts.
  private traced = false;
  private calls = 0;
  private over = false;
  // The text of each stdout event the runner sent.
  private readonly printed: string[] = [];
  private failedCall: RunError | null = null;
  // Every error a test runner reported, in order.
  private readonly errors: RunError[] = [];
  // For the earlier form of a runner's events: the last line seen at each depth.
  private readonly earlierLines: number[] = [];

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

    const { outcome, args } = this.outcome(name, rawArgs);
    this.calls += 1;
    const event: CallEvent = { type: "call", name };
    if (args.length > 0) event.args = args;
    if (outcome.result !== undefined) event.result = outcome.result;
    if (outcome.events && outcome.events.length > 0) event.events = outcome.events;
    if (outcome.done) event.done = true;
    // Without a line for each statement, each call is all that is known of its line, so it gets an entry of its own.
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
    return { status: "ok", value: outcome.result === undefined ? "" : String(outcome.result) };
  }

  // A line is about to run.
  lineStarted(line: number): void {
    this.traced = true;
    this.startEntry(line);
  }

  // A line set a variable. When the line isn't the one running now, it is one
  // that called a function and has carried on, so it gets a new entry.
  variableChanged(line: number, name: string, value: string): void {
    this.entryFor(line).events.push({ type: "variable_changed", name, value });
  }

  stdoutWritten(line: number | null, text: string): void {
    this.printed.push(text);
    this.entryFor(line).events.push({ type: "stdout", text });
  }

  // A syntax or compile error stops the program before any of it runs, so it stays out of the list.
  errorRaised(error: RunError): void {
    this.errors.push(error);
    if (error.kind !== "syntax" && error.kind !== "compile") this.entryFor(error.start_line).events.push({ type: "error", error });
  }

  // Adds one place to the stack of the last error, innermost first.
  errorFrameAdded(frame: NonNullable<RunError["stack"]>[number]): void {
    const error = this.errors[this.errors.length - 1];
    if (error) error.stack = [...(error.stack ?? []), frame];
  }

  linesStopped(line: number | null): void {
    this.entryFor(line).events.push({ type: "lines_stopped" });
    this.traced = false;
  }

  // Records an event that a test runner sent down the pipe. line is 0 when the event has none.
  record(type: string, line: number | null, data: Record<string, unknown>): void {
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
        this.errorRaised({ ...(data as unknown as RunError), start_line: typeof data.start_line === "number" ? data.start_line : null });
        break;
      case "error_frame_added":
        this.errorFrameAdded(data as { line: number; file?: string; function?: string });
        break;
      case "lines_stopped":
        this.linesStopped(line || null);
        break;
      default:
        this.recordEarlier(type, typeof data.line === "number" ? data.line : line, data);
    }
  }

  finish(end: RunEnd): ScenarioResult {
    const uncovered = uncoveredOutput(end.stdout ?? "", this.printed);
    if (uncovered) this.stdoutWritten(null, uncovered);

    const result: ScenarioResult = {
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
  private entryFor(line: number | null): LineExecuted {
    if (this.current && (line === null || this.current.line === line)) return this.current;
    return this.startEntry(line);
  }

  private startEntry(line: number | null): LineExecuted {
    this.current = { line, events: [] };
    this.lines.push(this.current);
    return this.current;
  }

  // A runner sends a timeout with no message, because the words are the same for every language.
  private timeout(message: string): RunError {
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
  private recordEarlier(type: string, line: number | null, data: Record<string, unknown>): void {
    const depth = Number(data.depth ?? 0);
    const variables = Object.entries((data.variables as Record<string, string> | undefined) ?? {});
    switch (type) {
      case "line": {
        if (!line) break;
        this.earlierLines.length = Math.min(this.earlierLines.length, depth + 1);
        const maker = this.earlierLines[depth];
        if (maker !== undefined) for (const [name, value] of variables) this.variableChanged(maker, name, value);
        this.lineStarted(line);
        // The first line of a function has no line before it, so it shows what the function starts with.
        if (maker === undefined) for (const [name, value] of variables) this.variableChanged(line, name, value);
        this.earlierLines[depth] = line;
        break;
      }
      case "variables": {
        const maker = this.earlierLines[depth];
        if (maker !== undefined) for (const [name, value] of variables) this.variableChanged(maker, name, value);
        break;
      }
      case "stdout":
        this.stdoutWritten(line || null, String(data.text ?? ""));
        break;
      case "error": {
        const start = typeof data.start_line === "number" ? data.start_line : line;
        this.errorRaised({ ...(data as unknown as RunError), start_line: start || null });
        break;
      }
    }
  }

  private outcome(name: string, rawArgs: string[]): { outcome: Outcome; args: Value[] } {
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
    const args: Value[] = rawArgs.map((raw, index) => {
      const type = spec.args[index].type;
      if (type === "number") return Number(raw);
      if (type === "boolean") return raw === "true";
      return raw;
    });
    return { outcome: this.rules.call(name, args), args };
  }
}

// The part of the program's plain output that no stdout event holds, such as a
// subprocess's output. Most runners send a print to the pipe in place of the
// output, so the whole output is left. A runner that also lets the print reach
// the output has every event's text in the output, in order, and those texts
// are cut out: with "a\n" and "b\n" sent, "a\nls says hi\nb\n" leaves "ls says hi\n".
export function uncoveredOutput(stdout: string, printed: string[]): string {
  let left = "";
  let from = 0;
  for (const text of printed) {
    if (!text) continue;
    const at = stdout.indexOf(text, from);
    if (at === -1) return stdout;
    left += stdout.slice(from, at);
    from = at + text.length;
  }
  return left + stdout.slice(from);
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
