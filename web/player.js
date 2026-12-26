// Plays one scenario's steps on a timeline that can be paused and moved to any time.
//
// A view turns each step into animations. Every animation is created paused, and
// the player sets the same time on all of them, so scrubbing backwards works.

const QUIET_STEP = 90;
const TAIL = 350;

export class Player {
  constructor({ stage, view, scenario, onTime }) {
    this.onTime = onTime;
    this.animations = [];
    this.frames = [];
    this.time = 0;
    this.speed = 1;
    this.playing = false;

    stage.replaceChildren();
    stage.className = "stage";
    const world = view.create(stage, scenario.initial);

    let time = 0;
    let end = 0;
    for (const [index, step] of (scenario.steps || []).entries()) {
      const drawn = world.step(step) || {};
      for (const animation of drawn.animations || []) {
        const at = time + (animation.at || 0);
        const duration = Math.max(animation.duration || 0, 1);
        const handle = animation.target.animate(animation.keyframes, {
          delay: at,
          duration,
          easing: animation.easing || "ease-in-out",
          fill: "forwards"
        });
        handle.pause();
        this.animations.push(handle);
        end = Math.max(end, at + duration);
      }
      const duration = drawn.duration || QUIET_STEP;
      this.frames.push({ index, step, time, end: time + duration });
      time += duration;
    }
    this.duration = this.frames.length > 0 ? Math.max(time, end) + TAIL : 0;
    this.seek(0);
  }

  frameAt(time) {
    let found = null;
    for (const frame of this.frames) {
      if (frame.time > time) break;
      found = frame;
    }
    return found;
  }

  get finished() {
    return this.time >= this.duration;
  }

  seek(time) {
    this.time = Math.min(Math.max(time, 0), this.duration);
    for (const animation of this.animations) animation.currentTime = this.time;
    this.onTime(this);
  }

  play() {
    if (this.duration === 0 || this.playing) return;
    if (this.finished) this.seek(0);
    this.playing = true;
    let last = performance.now();
    const tick = (now) => {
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

  pause() {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.onTime(this);
  }

  toggle() {
    this.playing ? this.pause() : this.play();
  }

  // Moves to the start of the next or previous call.
  stepBy(direction) {
    this.pause();
    const current = this.frameAt(this.time);
    const index = (current ? current.index : -1) + direction;
    if (index < 0) return this.seek(0);
    if (index >= this.frames.length) return this.seek(this.duration);
    this.seek(this.frames[index].time);
  }

  destroy() {
    this.pause();
    for (const animation of this.animations) animation.cancel();
  }
}
