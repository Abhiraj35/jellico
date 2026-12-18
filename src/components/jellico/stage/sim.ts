// The jelly's physics, kept free of any drawing so it can be tested on its own.
import { PIECES } from "../content";
import { workOf } from "./molds";

export const MAX_PIECES = PIECES;
export const CORE = "jellico";

export type Rgb = [number, number, number];

export type Body = {
  id: string;
  /** "core" is him, a "piece" was pulled off by hand, a "mate" stands beside him in the row of jobs. */
  kind: "core" | "piece" | "mate";
  /** The shape he is leaving, the one he is turning into, and how far along he is (1 = done). */
  mold: number;
  moldTo: number;
  morph: number;
  /** Click ripple: seconds since the poke, and its position relative to the body. */
  ripple: number;
  rippleX: number;
  rippleY: number;
  /** Where a mate has been told to stand. */
  tx: number;
  ty: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Where a loose piece rests, measured from the middle of the main body's spot. */
  ox: number;
  oy: number;
  r: number;
  rTo: number;
  /** Squash: a spring that makes him wobble after a poke. */
  sq: number;
  sqv: number;
  lean: number;
  leanv: number;
  col: Rgb;
  to: Rgb;
  held: boolean;
  dying: boolean;
  look: [number, number];
  open: number;
  blinkIn: number;
  phase: number;
  /** How far he tips over sideways, in radians: his working motion plus any cartwheel. */
  roll: number;
  /** A mate who is working sways, scribbles or pumps the way his job does. `effort` eases towards `busy`. */
  busy: boolean;
  effort: number;
  beat: number;
  /** A cartwheel in progress: 0 at the start, 1 when he is upright again. */
  wheel: number;
};

/** One of the tiny beads of jelly that circle him. */
export type Drop = { x: number; y: number; z: number; r: number; far: number; turn: number; tilt: number; pace: number; size: number };
const DROPS = [
  { far: 1.32, turn: 0, tilt: 0.5, pace: 0.21, size: 0.07 },
  { far: 1.5, turn: 2.4, tilt: -0.8, pace: 0.15, size: 0.05 },
  { far: 1.24, turn: 4.8, tilt: 0.15, pace: -0.18, size: 0.085 },
  { far: 1.62, turn: 7.2, tilt: 0.9, pace: 0.12, size: 0.045 },
  { far: 1.4, turn: 9.6, tilt: -0.3, pace: 0.25, size: 0.06 },
];

export type Strand = { ax: number; ay: number; bx: number; by: number; ra: number; rb: number; thin: number; life: number };

export type Hooks = {
  tap?: (id: string) => void;
  pinch?: (id: string) => void;
  returned?: (id: string) => void;
  sound?: (name: "pop" | "boing" | "gulp", size: number) => void;
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function newBody(id: string, x: number, y: number, r: number, col: Rgb, kind: Body["kind"] = "piece", mold = 0): Body {
  return {
    id, kind, mold, moldTo: mold, morph: 1, ripple: -1, rippleX: 0, rippleY: 0, tx: x, ty: y, x, y, vx: 0, vy: 0, ox: 0, oy: 0, r, rTo: r, sq: 0, sqv: 0, lean: 0, leanv: 0,
    col: [...col], to: [...col], held: false, dying: false, look: [0, 0], open: 1,
    blinkIn: 1.5 + Math.random() * 3, phase: Math.random() * 6, roll: 0, busy: false, effort: 0, beat: 1, wheel: 1,
  };
}

export class Sim {
  bodies: Body[];
  strand: Strand | null = null;
  drops: Drop[] = DROPS.map((d) => ({ ...d, x: 0, y: 0, z: 0, r: 0 }));
  home = { x: 0, y: 0, R: 100 };
  ptr = { x: 0, y: 0, seen: -10 };
  time = 0;
  calm = false;
  hooks: Hooks = {};
  private grab: { body: Body; moved: number; t0: number; lx: number; ly: number } | null = null;
  private made = 0;
  private glance = { t: 0, x: 0, y: 0 };
  private rippleChanges = new Map<string, { at: number; change: () => void }>();

  constructor(col: Rgb) {
    this.bodies = [newBody(CORE, 0, 0, 100, col, "core")];
  }

  get core(): Body {
    return this.bodies[0]!;
  }
  get pieces(): Body[] {
    return this.bodies.filter((b) => b.kind === "piece" && !b.dying);
  }
  find(id: string): Body | undefined {
    return this.bodies.find((b) => b.id === id);
  }

  /** Where he should sit and how big he should be. `snap` skips the flight there. */
  setHome(x: number, y: number, R: number, snap = false) {
    this.home = { x, y, R };
    if (snap) {
      const c = this.core;
      c.x = x; c.y = y; c.vx = c.vy = 0; c.r = c.rTo = this.coreSize();
      this.orbit(1);
    }
  }

  private coreSize() {
    return this.home.R * (1 - 0.055 * this.pieces.length);
  }

  hit(x: number, y: number): Body | null {
    for (const b of [...this.bodies].reverse()) {
      if (!b.dying && b.kind !== "mate" && Math.hypot(x - b.x, y - b.y) < b.r * 1.05) return b;
    }
    return null;
  }

  point(x: number, y: number) {
    if (this.grab) this.grab.moved += Math.hypot(x - this.grab.lx, y - this.grab.ly);
    if (this.grab) { this.grab.lx = x; this.grab.ly = y; }
    this.ptr = { x, y, seen: this.time };
  }

  down(x: number, y: number): boolean {
    this.point(x, y);
    const body = this.hit(x, y);
    if (!body) return false;
    this.grab = { body, moved: 0, t0: this.time, lx: x, ly: y };
    if (body !== this.core) body.held = true;
    return true;
  }

  up() {
    const g = this.grab;
    if (!g) return;
    this.grab = null;
    const core = this.core;
    const tap = g.moved < 8 && this.time - g.t0 < 0.45;
    if (g.body === core) {
      const pull = clamp(Math.hypot(this.ptr.x - core.x, this.ptr.y - core.y) / (core.r * 1.8), 0, 1);
      if (this.strand) this.strand.life = 0.22;
      core.sqv += tap ? 2.6 : 1.4 + 2.8 * pull;
      this.hooks.sound?.("boing", 1);
      if (tap) this.hooks.tap?.(CORE);
      return;
    }
    const piece = g.body;
    piece.held = false;
    if (tap) {
      piece.sqv += 2.4;
      this.hooks.tap?.(piece.id);
    } else if (Math.hypot(piece.x - core.x, piece.y - core.y) < core.r * 0.95 + piece.r * 0.3) {
      this.absorb(piece.id);
      return;
    }
    piece.ox = piece.x - this.home.x;
    piece.oy = piece.y - this.home.y;
  }

  paint(id: string, col: Rgb) {
    const b = this.find(id);
    if (b) b.to = [...col];
  }

  /** Let a soft wave travel first, then change once. A new click replaces a pending click. */
  ripple(id: string, change: () => void) {
    const b = this.find(id);
    if (!b) return;
    if (this.calm) { change(); return; }
    b.ripple = 0;
    b.rippleX = clamp((this.ptr.x - b.x) / b.r, -1, 1);
    b.rippleY = clamp((this.ptr.y - b.y) / b.r, -1, 1);
    this.rippleChanges.set(id, { at: this.time + 0.28, change });
  }

  /** Turns a body into another shape, with a wobble. */
  shape(id: string, mold: number) {
    const b = this.find(id);
    if (!b || b.moldTo === mold) return;
    if (b.morph >= 0.5) b.mold = b.moldTo;
    b.moldTo = mold;
    b.morph = b.mold === mold ? 1 : 0;
    b.sqv += 2.2;
  }

  /** A little jump, for when someone presses him and there is nothing to change. */
  hop(id: string = CORE) {
    const b = this.find(id);
    if (!b || b.held) return;
    b.vy -= b.r * 4;
    b.sqv -= 2;
    this.hooks.sound?.("boing", 1);
  }

  /** A mate starts or stops doing his job on the spot. */
  work(id: string, on: boolean) {
    const b = this.find(id);
    if (b) b.busy = on;
  }

  /** The job is done: he jumps, and turns a cartwheel unless the visitor asked for less motion. */
  cheer() {
    this.hop();
    if (!this.calm) this.core.wheel = 0;
  }

  /** Moves the beads round him. `k` is how much of the way they catch up (1 = at once). */
  private orbit(k: number) {
    const core = this.core;
    this.drops.forEach((d, i) => {
      const a = d.turn + (this.calm ? 0 : this.time * d.pace * 2 * Math.PI), far = d.far * core.r;
      const ox = Math.cos(a) * far, oy = Math.sin(a) * Math.sin(d.tilt) * far, spin = i * 0.9;
      const tx = core.x + ox * Math.cos(spin) - oy * Math.sin(spin), ty = core.y + ox * Math.sin(spin) + oy * Math.cos(spin);
      d.x += (tx - d.x) * k;
      d.y += (ty - d.y) * k;
      d.z = Math.sin(a) * Math.cos(d.tilt) * far;
      d.r = core.r * d.size;
    });
  }

  /** A tiny acknowledgement while somebody types, without making him jump. */
  tick() {
    this.core.sqv += 0.45;
  }

  get mates(): Body[] {
    return this.bodies.filter((b) => b.kind === "mate" && !b.dying);
  }

  /** Others step out of him: `who` names each one ("row-2" to "row2" in the row of jobs) with its shape and colour. */
  rowOut(who: { id: string; mold: number; col: Rgb }[]) {
    const core = this.core;
    this.bodies = this.bodies.filter((b) => b.kind !== "mate");
    for (const { id, mold, col } of who) {
      const mate = newBody(id, core.x, core.y, core.r * 0.2, col, "mate", mold);
      mate.rTo = 0;
      this.bodies.push(mate);
    }
    if (who.length) core.sqv += 2.6;
  }

  /** The row melts back into him. */
  rowIn() {
    for (const b of this.mates) b.dying = true;
  }

  /** Tells a mate where to stand and how big to be. `snap` puts him there at once. */
  place(id: string, x: number, y: number, r: number, snap = false) {
    const b = this.find(id);
    if (!b || b.dying) return;
    b.tx = x; b.ty = y; b.rTo = r;
    if (snap) { b.x = x; b.y = y; b.vx = b.vy = 0; b.r = r; }
  }

  /**
   * The row moved on by one: everybody keeps their body, but the one who reached the middle
   * is him now, and the one who fell off the far end comes back in at the near end as `fresh`.
   */
  rowTurn(dir: 1 | -1, fresh: { mold: number; col: Rgb }): Body | null {
    const mates = this.mates.sort((a, b) => Number(a.id.slice(3)) - Number(b.id.slice(3)));
    const half = mates.length / 2;
    if (!half) return null;
    const line = [...mates.slice(0, half), this.core, ...mates.slice(half)];
    const back = dir > 0 ? line.shift()! : line.pop()!;
    if (dir > 0) line.push(back);
    else line.unshift(back);
    back.mold = back.moldTo = fresh.mold;
    back.morph = 1;
    back.col = [...fresh.col];
    back.to = [...fresh.col];
    line.forEach((b, i) => {
      b.kind = i === half ? "core" : "mate";
      b.id = i === half ? CORE : `row${i - half}`;
    });
    const rest = this.bodies.filter((b) => !line.includes(b));
    this.bodies = [line[half]!, ...rest, ...line.filter((_, i) => i !== half)];
    this.grab = null;
    this.strand = null;
    return back;
  }

  absorb(id: string) {
    const b = this.find(id);
    if (!b || b.kind !== "piece" || b.dying) return;
    b.dying = true;
    b.held = false;
    if (this.grab?.body === b) this.grab = null;
  }

  gather() {
    for (const b of this.pieces) this.absorb(b.id);
  }

  private pinch() {
    const core = this.core;
    const piece = newBody(`piece-${++this.made}`, this.ptr.x, this.ptr.y, this.home.R * 0.22, core.col, "piece", core.moldTo);
    piece.to = [...core.to];
    piece.rTo = this.home.R * 0.36;
    piece.held = true;
    piece.sqv = 3;
    this.bodies.push(piece);
    const dx = this.ptr.x - core.x, dy = this.ptr.y - core.y, d = Math.hypot(dx, dy) || 1;
    core.vx -= (dx / d) * 520;
    core.vy -= (dy / d) * 520;
    core.sqv += 3.4;
    if (this.strand) this.strand.life = 0.2;
    if (this.grab) this.grab.body = piece;
    this.hooks.sound?.("pop", 1);
    this.hooks.pinch?.(piece.id);
  }

  step(dt: number) {
    dt = Math.min(dt, 1 / 30);
    this.time += dt;
    for (const [id, pending] of this.rippleChanges) {
      if (!this.find(id)) this.rippleChanges.delete(id);
      else if (this.time >= pending.at) {
        this.rippleChanges.delete(id);
        pending.change();
      }
    }
    const core = this.core, { home } = this, g = this.grab;
    const pulling = g?.body === core;

    // main body: a springy flight to wherever he belongs
    let tx = home.x, ty = home.y;
    if (pulling) {
      tx += clamp((this.ptr.x - home.x) * 0.2, -home.R, home.R);
      ty += clamp((this.ptr.y - home.y) * 0.2, -home.R, home.R);
    }
    this.fly(core, tx, ty, 90, 11, dt);
    core.rTo = this.coreSize();

    // pulling stretches a strand out of him; pull hard enough and it comes off
    if (pulling) {
      const dx = this.ptr.x - core.x, dy = this.ptr.y - core.y;
      const far = Math.hypot(dx, dy), u = clamp(far / (core.r * 1.8), 0, 1);
      if (far > core.r * 1.8 && this.pieces.length < MAX_PIECES && !this.mates.length) this.pinch();
      else if (far > core.r * 0.45 && g.moved >= 8) {
        const reach = Math.min(far, core.r * 2.5) / (far || 1);
        this.strand = {
          ax: core.x, ay: core.y, bx: core.x + dx * reach, by: core.y + dy * reach,
          ra: core.r * (0.62 - 0.2 * u), rb: core.r * (0.4 - 0.12 * u), thin: u, life: -1,
        };
        core.leanv += (clamp(dx / (core.r * 6), -0.3, 0.3) - core.lean) * dt * 30;
      }
    }
    const s = this.strand;
    if (s && s.life >= 0) {
      s.life -= dt;
      const k = 1 - Math.exp(-dt * 22);
      s.ax = core.x; s.ay = core.y;
      s.bx += (core.x - s.bx) * k; s.by += (core.y - s.by) * k;
      s.rb *= 1 - k * 0.6;
      if (s.life <= 0) this.strand = null;
    } else if (s && !pulling) this.strand = null;

    // loose pieces
    for (const b of this.bodies.slice(1)) {
      if (b.dying) {
        this.fly(b, core.x, core.y, 160, 16, dt);
        b.rTo = home.R * 0.2;
        if (Math.hypot(b.x - core.x, b.y - core.y) < core.r * 0.45) {
          this.bodies.splice(this.bodies.indexOf(b), 1);
          core.sqv += b.kind === "piece" ? 3 : 1;
          if (b.kind === "piece") {
            this.hooks.sound?.("gulp", 1);
            this.hooks.returned?.(b.id);
          }
        }
      } else if (b.kind === "mate") {
        this.fly(b, b.tx, b.ty, 90, 11, dt);
      } else if (b.held) {
        this.fly(b, this.ptr.x, this.ptr.y, 260, 24, dt);
      } else {
        const bob = this.calm ? 0 : Math.sin(this.time * 1.7 + b.phase) * b.r * 0.08;
        this.fly(b, home.x + b.ox, home.y + b.oy + bob, 70, 9, dt);
      }
    }

    for (const b of this.bodies) this.settle(b, dt);
    this.orbit(1 - Math.exp(-dt * 7));
  }

  private fly(b: Body, tx: number, ty: number, k: number, c: number, dt: number) {
    b.vx += (k * (tx - b.x) - c * b.vx) * dt;
    b.vy += (k * (ty - b.y) - c * b.vy) * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }

  private settle(b: Body, dt: number) {
    if (b.ripple >= 0) {
      b.ripple += dt;
      if (b.ripple >= 0.9) b.ripple = -1;
    }
    b.sqv += (-170 * b.sq - 7 * b.sqv) * dt;
    b.sq = clamp(b.sq + b.sqv * dt, -0.45, 0.45);
    b.leanv += (120 * (clamp(b.vx / 2600, -0.3, 0.3) - b.lean) - 9 * b.leanv) * dt;
    b.lean += b.leanv * dt;
    b.r += (b.rTo - b.r) * (1 - Math.exp(-dt * 9));
    b.morph = Math.min(1, b.morph + dt / 0.6);

    // a working mate moves the way his job does; a cartwheel goes on top
    b.effort += ((b.busy && !this.calm ? 1 : 0) - b.effort) * (1 - Math.exp(-dt * 4));
    const n = this.time + b.phase, e0 = b.effort;
    let roll = 0;
    switch (workOf(b.moldTo)) {
      case "scan": roll = Math.sin(n * 1.7) * 0.2; break;
      case "scribble": roll = Math.sin(n * 11) * 0.09 + Math.sin(n * 2.1) * 0.14; break;
      case "spin": roll = Math.sin(n * 1.5) * 0.3; break;
      case "rock": roll = Math.sin(n * 3) * 0.17; break;
      case "hop": roll = Math.sin(n * 2.7) * 0.09; break;
      case "pump":
        b.beat -= dt * e0;
        if (b.beat < 0) { b.beat = 1.16; b.sqv += 1.5; }
    }
    b.wheel = Math.min(1, b.wheel + dt / 0.9);
    const w = b.wheel;
    b.roll = roll * e0 + (w < 1 ? w * w * (3 - 2 * w) * 2 * Math.PI : 0);
    const k = 1 - Math.exp(-dt * 4.5);
    for (let i = 0; i < 3; i++) b.col[i] = b.col[i]! + (b.to[i]! - b.col[i]!) * k;

    // eyes follow the pointer, or wander when nothing is going on
    this.glance.t -= dt / this.bodies.length;
    if (this.glance.t < 0) this.glance = { t: 1.2 + Math.random() * 2.6, x: (Math.random() - 0.5) * 1.3, y: (Math.random() - 0.4) * 0.7 };
    let lx = this.glance.x, ly = this.glance.y;
    if (this.time - this.ptr.seen < 3.5) {
      const dx = this.ptr.x - b.x, dy = this.ptr.y - b.y, reach = Math.max(home2(this.home.R), 1);
      lx = dx / Math.hypot(dx, reach); ly = dy / Math.hypot(dy, reach);
    }
    const e = 1 - Math.exp(-dt * 10);
    b.look[0] += (lx - b.look[0]) * e;
    b.look[1] += (ly - b.look[1]) * e;
    b.blinkIn -= dt;
    if (b.blinkIn < -0.16) b.blinkIn = 1.5 + Math.random() * 4;
    b.open = this.calm || b.blinkIn > 0 ? 1 : Math.abs(b.blinkIn + 0.08) / 0.08;
  }
}

const home2 = (R: number) => R * 2.2;
