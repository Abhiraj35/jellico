// The row of everybody he can be: where it has slid to, and how big each one is drawn.
// No drawing and no page code here, so the swipe rules can be tested on their own.
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const wrap = (lo: number, hi: number, v: number) => lo + ((((v - lo) % (hi - lo)) + (hi - lo)) % (hi - lo));

type Ease = (t: number) => number;
const inOut: Ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const out: Ease = (t) => 1 - (1 - t) ** 4;

export class Reel {
  /** Where the row is, counted in people: 2.5 is halfway between the third and the fourth. */
  pos = 0;
  /** Where it is gliding to. */
  to = 0;
  /** Who he is being right now. */
  middle = 0;
  /** How many others show on each side: two on a wide screen, one on a phone. */
  sides = 2;
  /** Pixels between him and the one next to him. */
  step = 1;
  far = 0.78;
  /** Visitors who asked for less motion get no glide. */
  calm = false;
  private glide: { from: number; t: number; time: number; ease: Ease } | null = null;

  constructor(readonly count: number) {}

  start(index: number) {
    this.glide = null;
    this.pos = this.to = this.middle = Math.max(index, 0);
  }

  /** Who is at a place in the row, which runs round in a circle. */
  who(place = this.middle) {
    return wrap(0, this.count, place);
  }

  go(by: number) {
    this.move(Math.round(this.to) + by, 0.95, inOut);
  }

  /** Slides to somebody by the shorter way round. */
  goTo(index: number) {
    this.go(wrap(-this.count / 2, this.count / 2, index - Math.round(this.to)));
  }

  /** A finger is dragging the row. */
  push(pos: number) {
    this.glide = null;
    this.pos = this.to = pos;
  }

  /** The finger let go. `from` is where the drag began, `speed` is people per second. */
  release(from: number, speed = 0) {
    const moved = this.pos - from;
    let by = Math.round(moved + clamp(speed * 0.16, -2.5, 2.5));
    if (!by && Math.abs(moved) > 0.12) by = Math.sign(moved);
    const left = from + by - this.pos, along = speed * Math.sign(left);
    this.move(from + by, along > 1 ? clamp((4 * Math.abs(left)) / along, 0.6, 1.3) : 0.9, out);
  }

  /** Never leave the row stuck between two people. */
  rest() {
    if (this.pos % 1) this.move(Math.round(this.pos), 0.4, out);
  }

  private move(to: number, time: number, ease: Ease) {
    this.to = to;
    if (this.calm) {
      this.glide = null;
      this.pos = to;
    } else this.glide = { from: this.pos, t: 0, time, ease };
  }

  tick(dt: number) {
    const g = this.glide;
    if (!g) return;
    g.t = Math.min(1, g.t + dt / g.time);
    this.pos = lerp(g.from, this.to, g.ease(g.t));
    if (g.t >= 1) this.glide = null;
  }

  /**
   * How somebody `away` places from the middle is drawn: x in pixels from the middle,
   * `drop` and `size` as fractions of his full size.
   */
  at(away: number): { x: number; drop: number; size: number } {
    const r = Math.abs(away);
    const size =
      r <= 1 ? lerp(1, 0.56, r)
      : this.sides === 1 ? lerp(0.56, 0, (r - 1) * 2)
      : r <= 2 ? lerp(0.56, 0.36, r - 1)
      : lerp(0.36, 0, (r - 2) * 2);
    const along = r <= 1 ? r : 1 + (r - 1) * this.far;
    return { x: Math.sign(away) * along * this.step, drop: 0.1 * Math.min(r, 1), size: r < this.sides + 0.5 ? Math.max(size, 0) : 0 };
  }
}
