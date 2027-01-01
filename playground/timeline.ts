// Turns the record of a scenario into frames, which are the steps a student
// moves between, and gives each frame its time. This is the one place that
// does it, so the highlighted line, the animation, the printed output and the
// error tooltip all agree on when each thing happened.
//
// The record makes no choice about presentation, so these rules can change
// without a change to the engine, a test runner or a stored record:
//
// - Every call to the world is a frame.
// - A run of a line that makes no call, or one call, is one frame.
// - A run of a line that makes several calls is a frame for the line, then one for each call.
// - An error belongs to the last frame.
//
// Time follows Jiki's clock: it moves on by a tick for each frame that is a
// line, and by the length of its animation for each call to the world.

import type { CallEvent, LineExecuted, RunError, RunEvent } from "../core/result";

export const DEFAULT_TICK = 40;

export interface Frame {
  index: number;
  // The line of the student's code to highlight. 0 when the record doesn't say.
  line: number;
  // When the frame starts, in milliseconds from the start of the run.
  time: number;
  // When the next frame starts.
  end: number;
  // What happened during the frame, in order.
  events: RunEvent[];
  // The frame's call to the world, when it has one.
  call?: CallEvent;
}

export interface Timeline {
  frames: Frame[];
  duration: number;
  // The error that ended the run, and when the run reaches it.
  error: { error: RunError; time: number } | null;
}

export interface TimelineOptions {
  // How long a frame takes when it draws nothing.
  tick?: number;
  // How long a call's animation takes before the next frame may start. Zero for a call that draws nothing.
  lengthOf(call: CallEvent, time: number): number;
}

export function buildTimeline(lines: LineExecuted[], options: TimelineOptions): Timeline {
  const tick = options.tick ?? DEFAULT_TICK;
  const frames: Frame[] = [];
  let time = 0;
  let error: Timeline["error"] = null;

  const add = (line: number | null, events: RunEvent[]): void => {
    const call = events.find((event): event is CallEvent => event.type === "call");
    const length = (call && options.lengthOf(call, time)) || tick;
    frames.push({ index: frames.length, line: line ?? 0, time, end: time + length, events, ...(call ? { call } : {}) });
    time += length;
  };

  for (const { line, events } of lines) {
    const calls = events.filter((event) => event.type === "call").length;
    const last = frames[frames.length - 1];
    if (line === null && calls === 0 && last) {
      // Something with no line, such as output that arrived as one block, has no frame of its own to go in.
      last.events = [...last.events, ...events];
    } else if (calls <= 1) {
      add(line, events);
    } else {
      // Each frame after the line's own starts at a call and runs up to the next one.
      const starts = events.flatMap((event, index) => (event.type === "call" ? [index] : []));
      add(line, events.slice(0, starts[0]));
      starts.forEach((start, index) => add(line, events.slice(start, starts[index + 1])));
    }
  }

  for (const frame of frames) {
    for (const event of frame.events) {
      // An error shows once its frame has played, so a call that fails is drawn first.
      if (event.type === "error") error = { error: event.error, time: frame.end };
    }
  }
  return { frames, duration: time, error };
}

// The last frame that has started by a time.
export function frameAt(timeline: Timeline, time: number): Frame | null {
  let found: Frame | null = null;
  for (const frame of timeline.frames) {
    if (frame.time > time) break;
    found = frame;
  }
  return found;
}

// The last value of each variable up to and including a frame, with the ones
// the frame itself changed. The record has no depth, so this is one list for
// the whole program and not a list for each function.
export function variablesAt(timeline: Timeline, frame: Frame | null): { values: Record<string, string>; changed: string[] } {
  const values: Record<string, string> = {};
  const changed: string[] = [];
  if (!frame) return { values, changed };

  for (const candidate of timeline.frames) {
    if (candidate.index > frame.index) break;
    for (const event of candidate.events) {
      if (event.type !== "variable_changed") continue;
      values[event.name] = event.value;
      if (candidate === frame) changed.push(event.name);
    }
  }
  return { values, changed };
}

// Everything printed by a time, in order.
export function outputAt(timeline: Timeline, time: number, finished: boolean): string {
  let output = "";
  for (const frame of timeline.frames) {
    if (frame.time > time && !finished) break;
    for (const event of frame.events) {
      if (event.type === "stdout") output += event.text;
    }
  }
  return output;
}
