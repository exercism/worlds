// Plays one scenario's record on a timeline that can be paused and moved to any time.
//
// core/timeline.ts gives every event its time. The world's animator turns each
// call into animations. Every animation is created paused, and the player sets
// the same time on all of them, so scrubbing backwards works.

import type { CreateAnimator } from "../core/animator";
import type { RunEvent } from "../core/result";
import { buildTimeline, momentAt, type Moment, type Timeline } from "../core/timeline";

const TAIL = 350;

export class Player {
  readonly timeline: Timeline;
  readonly duration: number;
  time = 0;
  speed = 1;
  playing = false;
  private readonly animations: globalThis.Animation[] = [];
  private raf = 0;

  constructor(
    stage: HTMLElement,
    createAnimator: CreateAnimator<any>,
    initial: unknown,
    events: RunEvent[],
    tick: number | undefined,
    private readonly onTime: (player: Player) => void
  ) {
    stage.replaceChildren();
    stage.className = "stage";
    const animator = createAnimator(stage, initial);

    let end = 0;
    this.timeline = buildTimeline(events, {
      tick,
      lengthOf: (call, time) => {
        const drawn = animator.step(call);
        for (const animation of drawn?.animations ?? []) {
          const at = time + (animation.at ?? 0);
          const duration = Math.max(animation.duration, 1);
          const handle = animation.target.animate(animation.keyframes, {
            delay: at,
            duration,
            easing: animation.easing ?? "ease-in-out",
            fill: "forwards"
          });
          handle.pause();
          this.animations.push(handle);
          end = Math.max(end, at + duration);
        }
        return drawn?.duration ?? 0;
      }
    });
    this.duration = this.timeline.stops.length > 0 ? Math.max(this.timeline.duration, end) + TAIL : 0;
    this.seek(0);
  }

  // The line, call or error that the run has reached.
  get stop(): Moment | null {
    return momentAt(this.timeline.stops, this.time);
  }

  get finished(): boolean {
    return this.time >= this.duration;
  }

  seek(time: number): void {
    this.time = Math.min(Math.max(time, 0), this.duration);
    for (const animation of this.animations) animation.currentTime = this.time;
    this.onTime(this);
  }

  play(): void {
    if (this.duration === 0 || this.playing) return;
    if (this.finished) this.seek(0);
    this.playing = true;
    let last = performance.now();
    const tick = (now: number) => {
      if (!this.playing) return;
      this.seek(this.time + (now - last) * this.speed);
      last = now;
      if (this.finished) {
        this.playing = false;
        this.onTime(this);
      } else {
        this.raf = requestAnimationFrame(tick);
      }
    };
    this.raf = requestAnimationFrame(tick);
    this.onTime(this);
  }

  pause(): void {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.onTime(this);
  }

  toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  // Moves to the next or previous line, call or error.
  stepBy(direction: number): void {
    this.pause();
    const stops = this.timeline.stops;
    const current = this.stop;
    // Stepping back from part way through a stop goes to the start of that stop.
    if (direction < 0 && current && this.time > current.time) return this.seek(current.time);
    const index = (current ? stops.indexOf(current) : -1) + direction;
    if (index < 0) return this.seek(0);
    if (index >= stops.length) return this.seek(this.duration);
    this.seek(stops[index].time);
  }

  destroy(): void {
    this.pause();
    for (const animation of this.animations) animation.cancel();
  }
}
