// Turns the ordered record of a scenario into times. This is the one place
// that does it, so the highlighted line, the animation, the printed output and
// the error tooltip all agree on when each thing happened.
//
// The rule follows Jiki's clock: time moves on by a tick for each line that
// ran, and by the length of its animation for each call to the world.

import type { CallEvent, RunEvent } from "./result";

export const DEFAULT_TICK = 40;

export interface Moment {
  index: number;
  event: RunEvent;
  // When the event starts, in milliseconds from the start of the run.
  time: number;
  // When the next event starts.
  end: number;
  // The line of the student's code that the event belongs to, when it has one.
  line: number;
}

export interface Timeline {
  moments: Moment[];
  // The moments a student can step between: the lines, calls and errors.
  stops: Moment[];
  duration: number;
}

export interface TimelineOptions {
  // How long one executed line takes.
  tick?: number;
  // How long a call's animation takes before the next event may start. Zero for a call that draws nothing.
  lengthOf(call: CallEvent, time: number): number;
}

export function buildTimeline(events: RunEvent[], options: TimelineOptions): Timeline {
  const tick = options.tick ?? DEFAULT_TICK;
  const traced = events.some((event) => event.type === "line");
  const moments: Moment[] = [];
  let time = 0;

  events.forEach((event, index) => {
    let length = 0;
    let line = 0;
    switch (event.type) {
      case "line":
        length = tick;
        line = event.line;
        break;
      case "call":
        // When the lines aren't reported, a call stands for its line, so it takes at least a tick.
        length = options.lengthOf(event, time) || (traced ? 0 : tick);
        line = event.line;
        break;
      case "stdout":
        line = event.line ?? 0;
        break;
      case "error":
        line = event.error.start_line ?? 0;
        break;
    }
    moments.push({ index, event, time, end: time + length, line });
    time += length;
  });

  // With every line reported, a call belongs to the line before it, so it isn't a stop of its own.
  const stops = moments.filter(({ event }) => event.type === "line" || event.type === "error" || (event.type === "call" && !traced));
  return { moments, stops, duration: time };
}

// The last moment in a list that has started by a time.
export function momentAt(moments: Moment[], time: number): Moment | null {
  let found: Moment | null = null;
  for (const moment of moments) {
    if (moment.time > time) break;
    found = moment;
  }
  return found;
}

// The variables in the function that is running at a moment, with the ones the
// moment's own line changed.
export function variablesAt(timeline: Timeline, moment: Moment | null): { values: Record<string, string>; changed: string[] } {
  const scopes: Record<string, string>[] = [{}];
  if (!moment) return { values: {}, changed: [] };

  for (const candidate of timeline.moments) {
    if (candidate.index > moment.index) break;
    if (candidate.event.type !== "line") continue;
    const { depth, variables } = candidate.event;
    scopes.length = Math.min(scopes.length, depth + 1);
    while (scopes.length <= depth) scopes.push({});
    Object.assign(scopes[depth], variables);
  }
  const changed = moment.event.type === "line" ? Object.keys(moment.event.variables ?? {}) : [];
  return { values: scopes[scopes.length - 1], changed };
}

// Everything printed by a time, in order.
export function outputAt(timeline: Timeline, time: number, finished: boolean): string {
  let output = "";
  for (const moment of timeline.moments) {
    if (moment.event.type !== "stdout") continue;
    if (moment.time <= time || finished) output += moment.event.text;
  }
  return output;
}
