/* Adapted from https://freedesignmd.com/r/glass-tab-bar.json (GlassTabBar).
MIT License

Copyright (c) 2026 Tammo Elsner

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
import { useRef, useEffect } from "react";
export type SpringConfig = { stiffness?: number; damping?: number; mass?: number; precision?: number };

/** Semi-implicit Euler spring integrated in rAF. Drives transforms through `onUpdate`. */
export class Spring {
  value: number;
  target: number;
  velocity = 0;
  stiffness: number;
  damping: number;
  mass: number;
  precision: number;
  private raf = 0;
  private last = 0;
  constructor(value: number, public onUpdate: (v: number, s: Spring) => void, cfg: SpringConfig = {}) {
    this.value = this.target = value;
    this.stiffness = cfg.stiffness ?? 380;
    this.damping = cfg.damping ?? 30;
    this.mass = cfg.mass ?? 1;
    this.precision = cfg.precision ?? 0.001;
  }
  /** Animate to `target`, optionally injecting a velocity (units/s). */
  to(target: number, velocity?: number) {
    this.target = target;
    if (velocity !== undefined) this.velocity = velocity;
    if (!this.raf && typeof requestAnimationFrame !== "undefined") {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }
  }
  /** Jump without animating. */
  set(v: number) {
    this.stop();
    this.value = this.target = v;
    this.velocity = 0;
    this.onUpdate(v, this);
  }
  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  get active() {
    return this.raf !== 0;
  }
  private tick = (now: number) => {
    const dt = Math.min(Math.max((now - this.last) / 1000, 0), 1 / 30);
    this.last = now;
    const steps = 4;
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const f = -this.stiffness * (this.value - this.target) - this.damping * this.velocity;
      this.velocity += (f / this.mass) * h;
      this.value += this.velocity * h;
    }
    const p = this.precision;
    if (Math.abs(this.velocity) < p * 10 && Math.abs(this.value - this.target) < p) {
      this.value = this.target;
      this.velocity = 0;
      this.raf = 0;
      this.onUpdate(this.value, this);
      return;
    }
    this.onUpdate(this.value, this);
    this.raf = requestAnimationFrame(this.tick);
  };
}

/** A stable Spring for the component's lifetime. `onUpdate` may change between renders. */
export function useSpring(initial: number, onUpdate: (v: number) => void, cfg?: SpringConfig): Spring {
  const cb = useRef(onUpdate);
  cb.current = onUpdate;
  const ref = useRef<Spring | null>(null);
  if (!ref.current) ref.current = new Spring(initial, (v) => cb.current(v), cfg);
  useEffect(() => () => ref.current?.stop(), []);
  return ref.current;
}
export function createVelocityTracker() {
  let samples: { x: number; y: number; t: number }[] = [];
  return {
    reset() {
      samples = [];
    },
    push(x: number, y: number, t = performance.now()) {
      samples.push({ x, y, t });
      while (samples.length > 2 && t - samples[0].t > 80) samples.shift();
    },
    get(): { vx: number; vy: number } {
      if (samples.length < 2) return { vx: 0, vy: 0 };
      const a = samples[0];
      const b = samples[samples.length - 1];
      const dt = Math.max((b.t - a.t) / 1000, 1 / 240);
      return { vx: (b.x - a.x) / dt, vy: (b.y - a.y) / dt };
    },
  };
}
