// Plays one scenario's steps on a timeline that can be paused and moved to any time.
//
// An animator turns each step into animations. Every animation is created
// paused, and the player sets the same time on all of them, so scrubbing
// backwards works.

import type { CreateAnimator } from "../core/animator";
import type { Step } from "../core/result";

const QUIET_STEP = 90;
const TAIL = 350;

export interface Frame {
  index: number;
  step: Step;
  time: number;
  end: number;
}

export class Player {
  readonly frames: Frame[] = [];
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
    steps: Step[],
    private readonly onTime: (player: Player) => void
  ) {
    stage.replaceChildren();
    stage.className = "stage";
    const animator = createAnimator(stage, initial);

    let time = 0;
    let end = 0;
    steps.forEach((step, index) => {
      const drawn = animator.step(step);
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
      const duration = drawn?.duration || QUIET_STEP;
      this.frames.push({ index, step, time, end: time + duration });
      time += duration;
    });
    this.duration = this.frames.length > 0 ? Math.max(time, end) + TAIL : 0;
    this.seek(0);
  }

  frameAt(time: number): Frame | null {
    let found: Frame | null = null;
    for (const frame of this.frames) {
      if (frame.time > time) break;
      found = frame;
    }
    return found;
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

  // Moves to the start of the next or previous call.
  stepBy(direction: number): void {
    this.pause();
    const current = this.frameAt(this.time);
    const index = (current ? current.index : -1) + direction;
    if (index < 0) return this.seek(0);
    if (index >= this.frames.length) return this.seek(this.duration);
    this.seek(this.frames[index].time);
  }

  destroy(): void {
    this.pause();
    for (const animation of this.animations) animation.cancel();
  }
}
