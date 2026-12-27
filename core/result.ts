// The record of a run. The engine writes it, the browser host builds the same
// thing, and the player plays it.

import type { Value, WorldEvent } from "./world";

// What a test runner can do when it runs code, in the two groups the test
// runners use. Only the programs group matters here.
export interface Features {
  tests: string[];
  programs: string[];
}

export const NO_FEATURES: Features = { tests: [], programs: [] };

// An error in the test runners' neutral format. "world" is the one kind that
// comes from a world's rules and not from a test runner.
export interface RunError {
  kind: "world" | "syntax" | "compile" | "runtime" | "timeout";
  message: string;
  // null when the error isn't about a line.
  start_line: number | null;
  type?: string;
  file?: string;
  start_column?: number;
  end_line?: number;
  end_column?: number;
  stack?: { line: number; file?: string; function?: string }[];
  raw?: string;
}

// A call to one of the world's functions, with what the world did about it.
export interface CallEvent {
  type: "call";
  name: string;
  args?: Value[];
  result?: Value;
  // What the world's animator draws for the call.
  events?: WorldEvent[];
  // Set when the call completed the scenario, which ends the run.
  done?: boolean;
}

// The line set a variable. The value is text, written as the language writes it.
export interface VariableChangedEvent {
  type: "variable_changed";
  name: string;
  value: string;
}

// Something the code printed. With the stdout_per_line feature there is one for
// each print. Without it there is one at the end with everything.
export interface StdoutEvent {
  type: "stdout";
  text: string;
}

// The run failed here: a world's rules refused a call, the program raised an
// error, or it ran for too long.
export interface ErrorEvent {
  type: "error";
  error: RunError;
}

// The test runner stopped reporting lines because there were too many. The
// entries after this one are world calls only.
export interface LinesStoppedEvent {
  type: "lines_stopped";
}

export type RunEvent = CallEvent | VariableChangedEvent | StdoutEvent | ErrorEvent | LinesStoppedEvent;

// One run of a line, with everything that happened during it, in order. A line
// that calls a function and then carries on has an entry before the function's
// lines and another after them.
export interface LineExecuted {
  // null when the runner doesn't know which line something came from.
  line: number | null;
  events: RunEvent[];
}

export interface ScenarioResult {
  slug: string;
  name: string;
  description: string;
  status: "pass" | "fail" | "error";
  message: string;
  // The line to mark, when the scenario stopped on one.
  line?: number;
  // The error that stopped the scenario. A syntax or compile error is only
  // here, because nothing ran. Any other error is also in lines_executed, at
  // the place where it happened.
  error?: RunError;
  initial: unknown;
  // One entry for each run of a line, in order. With the executed_lines
  // feature there is an entry for every line that ran. Without it there is an
  // entry for each world call. The record has no times: core/timeline.ts works
  // those out.
  lines_executed: LineExecuted[];
  // What the program wrote to its error output, as it came.
  stderr?: string;
  exit_code: number;
  timed_out?: boolean;
}

export interface TaskConfig {
  slug: string;
  name: string;
  bonus?: boolean;
  scenarios: string[];
}

export interface TaskResult {
  slug: string;
  name: string;
  bonus: boolean;
  status: "pass" | "fail" | "error";
  scenarios: string[];
}

export interface RunResult {
  world: string;
  project: string;
  language: string;
  features: Features;
  // "pass" once every task that isn't a bonus has passed.
  status: "pass" | "fail" | "error";
  // Set when the code couldn't be built, so no scenario ran.
  message?: string;
  line?: number;
  output?: string;
  tasks: TaskResult[];
  scenarios: ScenarioResult[];
}

// How the student's program ended, from whatever ran it.
export interface RunEnd {
  exitCode: number;
  timedOut?: boolean;
  timeoutSeconds?: number;
  // Everything the program printed, for a runner that doesn't send each print.
  stdout?: string;
  stderr?: string;
  // A line found in the error output, for a runner that doesn't send errors as data.
  guessedLine?: number;
}
