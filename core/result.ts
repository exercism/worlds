// The record of a run. The engine writes it, the browser host builds the same
// thing, and the player plays it.

import type { WorldError, WorldEvent } from "./world";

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

// A line of the student's code that ran. With the executed_lines feature there
// is one for every line.
export interface LineEvent {
  type: "line";
  line: number;
  // How many of the student's own functions were running.
  depth: number;
  // The variables this line changed, each as text.
  variables?: Record<string, string>;
}

// A call to one of the world's functions, with what the world did about it.
export interface CallEvent {
  type: "call";
  line: number;
  name: string;
  args?: string[];
  result?: string;
  events?: WorldEvent[];
  error?: WorldError;
  done?: boolean;
}

// Something the code printed. With the stdout_per_line feature there is one for
// each print, with its line. Without it there is one at the end with everything.
export interface StdoutEvent {
  type: "stdout";
  line?: number;
  text: string;
}

export interface ErrorEvent {
  type: "error";
  error: RunError;
}

// The test runner stopped reporting lines because there were too many.
export interface LinesStoppedEvent {
  type: "lines_stopped";
  line: number;
}

export type RunEvent = LineEvent | CallEvent | StdoutEvent | ErrorEvent | LinesStoppedEvent;

export interface ScenarioResult {
  slug: string;
  name: string;
  description: string;
  status: "pass" | "fail" | "error";
  message: string;
  // The line to mark, when the scenario stopped on one.
  line?: number;
  error?: RunError;
  initial: unknown;
  // Everything that happened, in the order it happened. The record has no
  // times: core/timeline.ts works those out.
  events: RunEvent[];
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
