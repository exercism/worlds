// Plays one scenario's record on a timeline that can be paused and moved to any time.
//
// core/timeline.ts turns the record into frames and gives each its time. The world's animator turns each
// call into animations. Every animation is created paused, and the player sets
// the same time on all of them, so scrubbing backwards works.

import type { CreateAnimator } from "../core/animator";
import type { LineExecuted } from "../core/result";
import { buildTimeline, frameAt, type Frame, type Timeline } from "../core/timeline";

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
    lines: LineExecuted[],
    tick: number | undefined,
    private readonly onTime: (player: Player) => void
  ) {
    stage.replaceChildren();
    stage.className = "stage";
    const animator = createAnimator(stage, initial);

    let end = 0;
    this.timeline = buildTimeline(lines, {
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
    this.duration = this.timeline.frames.length > 0 ? Math.max(this.timeline.duration, end) + TAIL : 0;
    this.seek(0);
  }

  // The frame that the run has reached.
  get frame(): Frame | null {
    return frameAt(this.timeline, this.time);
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

  // Moves to the next or previous frame.
  stepBy(direction: number): void {
    this.pause();
    const frames = this.timeline.frames;
    const current = this.frame;
    // Stepping back from part way through a frame goes to the start of that frame.
    if (direction < 0 && current && this.time > current.time) return this.seek(current.time);
    const index = (current ? current.index : -1) + direction;
    if (index < 0) return this.seek(0);
    if (index >= frames.length) return this.seek(this.duration);
    this.seek(frames[index].time);
  }

  destroy(): void {
    this.pause();
    for (const animation of this.animations) animation.cancel();
  }
}
