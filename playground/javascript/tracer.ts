// What the rewritten code calls as it runs. instrument.ts puts the calls in.
// The tracer turns them into the record's lines, each with the variables it changed.

import type { Session } from "../../core/session";
import { inspect } from "./inspect";

export const LINE_LIMIT = 10_000;

type Readers = Record<string, () => unknown>;

// Thrown to stop the student's code when the run is over.
export class RunOver {
  constructor(
    readonly exitCode: number,
    readonly timedOut = false
  ) {}
}

export class Tracer {
  private depth = 0;
  private lines = 0;
  private stopped = false;
  // What each variable held when it was last read, for each function that is running.
  private readonly held: Record<string, string>[] = [];
  // True straight after a for...of or for...in loop reports that it is starting.
  private starting = false;
  private readonly deadline: number;

  constructor(
    private readonly session: Session,
    timeoutSeconds: number,
    private readonly now: () => number = () => performance.now()
  ) {
    this.deadline = this.now() + timeoutSeconds * 1000;
  }

  // A line is about to run. Any change seen now was made by the line before it.
  // own has the variables that this line sets as it is reached, such as a loop's counter.
  l(line: number, depth: number, variables: Readers, own?: Readers): void {
    this.depth = depth;
    this.starting = false;
    if (this.now() >= this.deadline) {
      if (!this.stopped && this.held[depth]) this.note(depth, variables);
      this.session.record("error", line, { kind: "timeout", message: "", file: "main.js", start_line: line });
      throw new RunOver(1, true);
    }
    if (this.stopped) return;
    this.lines += 1;
    if (this.lines > LINE_LIMIT) {
      this.stopped = true;
      this.session.record("lines_stopped", line, {});
      return;
    }

    if (this.held[depth]) {
      this.note(depth, variables);
      this.session.record("line", line, { depth });
    } else {
      // The first line of a function has no line before it, so it shows what the function starts with.
      this.held[depth] = {};
      this.session.record("line", line, { depth });
      this.note(depth, variables);
    }
    if (own) this.note(depth, own);
  }

  // A for...of or for...in loop is starting.
  p(line: number, depth: number, variables: Readers): void {
    this.l(line, depth, variables);
    this.starting = true;
  }

  // A turn of a for...of or for...in loop is starting. The first turn belongs
  // to the line that p reported, so that the loop's first line isn't shown twice.
  n(line: number, depth: number, variables: Readers, own: Readers): void {
    if (!this.starting || this.stopped) return this.l(line, depth, variables, own);
    this.starting = false;
    this.note(depth, own);
  }

  // A function or the program reached its end.
  e(depth: number, variables: Readers): void {
    if (!this.stopped && this.held[depth]) this.note(depth, variables);
  }

  // A function started. Returns its depth.
  i(): number {
    this.depth += 1;
    this.held.length = Math.min(this.held.length, this.depth);
    return this.depth;
  }

  // A function ended.
  o(depth: number): void {
    this.depth = depth - 1;
  }

  // The student's code caught something.
  c(thrown: unknown): void {
    if (thrown instanceof RunOver) throw thrown;
  }

  // Adds the variables that have changed to the last line at a depth.
  private note(depth: number, variables: Readers): void {
    const held = this.held[depth];
    const changed: Record<string, string> = {};
    for (const name of Object.keys(variables)) {
      let value: unknown;
      try {
        value = variables[name]();
      } catch {
        // The variable isn't set yet.
        continue;
      }
      if (typeof value === "function") continue;
      const text = inspect(value);
      if ((held[name] ?? "undefined") !== text) changed[name] = text;
      held[name] = text;
    }
    if (Object.keys(changed).length > 0) this.session.changed(depth, changed);
  }
}
