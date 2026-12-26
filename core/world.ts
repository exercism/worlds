// What a world is, as the engine and the browser host see it.
// A world's rules are plain logic: no page, no timers, no network, and no
// randomness other than the host's random().

export type Value = string | number | boolean;
export type ValueType = "number" | "string" | "boolean";

export interface FunctionSpec {
  name: string;
  args: { name: string; type: ValueType }[];
  returns: ValueType | null;
  description: string;
}

export interface WorldEvent {
  type: string;
  [detail: string]: unknown;
}

export interface WorldError {
  code: string;
  message: string;
}

export interface Outcome {
  result?: Value;
  events?: WorldEvent[];
  // An error ends the run as a failure.
  error?: WorldError;
  // done ends the run early because the scenario is complete.
  done?: boolean;
}

export interface Host {
  // A number from 0 up to 1, from a seed, so that a run can be repeated.
  random(): number;
}

export interface Rules {
  // What the animator needs to draw the starting state.
  initial(): unknown;
  call(name: string, args: Value[]): Outcome;
}

export interface CheckResult {
  passed: boolean;
  message: string;
}

export type Check<R> = (rules: R) => CheckResult;

export interface Scenario<Setup, R> {
  slug: string;
  name: string;
  description: string;
  setup: Setup;
  seed?: number;
  // Run in order once the student's code has ended without an error.
  checks: Check<R>[];
}

export interface World<Setup = any, R extends Rules = any> {
  slug: string;
  title: string;
  blurb: string;
  functions: FunctionSpec[];
  create(setup: Setup, host: Host): R;
  scenarios: Scenario<Setup, R>[];
}

export function fail(code: string, message: string, events?: WorldEvent[]): Outcome {
  return { error: { code, message }, events };
}
