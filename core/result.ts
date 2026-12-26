// The record of a run. The engine writes it, the browser host builds the same
// thing, and the player plays it.

import type { WorldError, WorldEvent } from "./world";

export interface Step {
  name: string;
  line: number;
  args?: string[];
  result?: string;
  events?: WorldEvent[];
  error?: WorldError;
  done?: boolean;
}

// An error with the line it happened on. A world's rules give one when a call
// breaks them. For a syntax error or an exception, whatever ran the code has to
// report it, which it says it can do with the line_errors feature.
export interface RunError {
  kind: "world" | "syntax" | "runtime" | "timeout";
  line: number;
  column?: number;
  class?: string;
  message: string;
}

export interface ScenarioResult {
  slug: string;
  name: string;
  description: string;
  status: "pass" | "fail" | "error";
  message: string;
  line?: number;
  error?: RunError;
  initial: unknown;
  steps: Step[];
  stdout?: string;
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
  version: 1;
  world: string;
  project: string;
  language: string;
  features: string[];
  // "pass" once every task that isn't a bonus has passed.
  status: "pass" | "fail" | "error";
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
  stdout?: string;
  stderr?: string;
  error?: RunError;
  stoppedLine?: number;
  guessedLine?: number;
}
